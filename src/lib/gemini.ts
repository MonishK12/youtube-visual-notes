import { GoogleGenAI, Type, createPartFromUri, type Schema } from "@google/genai";
import type {
  ChartSpec,
  ChatMessage,
  DiagramSpec,
  GeneratedNotes,
  NoteDepth,
  NoteSection,
} from "./types";
import { canonicalYouTubeUrl, formatTimestamp, parseTimestampToSeconds } from "./youtube";

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

function createClient(explicitApiKey?: string): GoogleGenAI {
  const apiKey = explicitApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  const useEnterprise = process.env.GOOGLE_GENAI_USE_ENTERPRISE === "true";

  if (useEnterprise) {
    if (apiKey && !process.env.GOOGLE_CLOUD_PROJECT) {
      return new GoogleGenAI({ enterprise: true, apiKey });
    }
    return new GoogleGenAI({
      enterprise: true,
      project: process.env.GOOGLE_CLOUD_PROJECT,
      location: process.env.GOOGLE_CLOUD_LOCATION || "global",
    });
  }

  if (!apiKey) {
    throw new Error(
      "Missing Gemini API key. Provide GEMINI_API_KEY in .env.local or enter your key in the Studio settings."
    );
  }

  return new GoogleGenAI({ apiKey });
}

const diagramSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    caption: { type: Type.STRING },
    diagramType: {
      type: Type.STRING,
      enum: ["flowchart", "sequence", "mindmap", "state", "class", "er"],
    },
    mermaidCode: {
      type: Type.STRING,
      description:
        "Valid Mermaid.js syntax WITHOUT markdown code fences. Always wrap labels containing parentheses, slashes, or colons in double quotes, e.g. A[\"Input (x)\"] --> B[\"Output\"].",
    },
  },
  required: ["title", "caption", "diagramType", "mermaidCode"],
};

const chartSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    subtitle: { type: Type.STRING },
    chartType: {
      type: Type.STRING,
      enum: ["bar", "line", "area", "pie"],
    },
    xAxisLabel: { type: Type.STRING },
    yAxisLabel: { type: Type.STRING },
    isEstimated: {
      type: Type.BOOLEAN,
      description:
        "True if numbers are illustrative/conceptual based on qualitative explanation in video; false if exact numbers shown or spoken in video.",
    },
    series: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          label: { type: Type.STRING },
        },
        required: ["key", "label"],
      },
    },
    rows: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          values: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                seriesKey: { type: Type.STRING },
                value: { type: Type.NUMBER },
              },
              required: ["seriesKey", "value"],
            },
          },
        },
        required: ["category", "values"],
      },
    },
  },
  required: ["title", "subtitle", "chartType", "isEstimated", "series", "rows"],
};

const notesResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: { type: Type.STRING },
    context: {
      type: Type.OBJECT,
      properties: {
        topicDomain: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
        coreThesis: { type: Type.STRING },
        glossary: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING },
              contextInVideo: { type: Type.STRING },
            },
            required: ["term", "definition", "contextInVideo"],
          },
        },
      },
      required: ["topicDomain", "targetAudience", "prerequisites", "coreThesis", "glossary"],
    },
    overallDiagram: diagramSchema,
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          timestamp: { type: Type.STRING, description: "MM:SS or HH:MM:SS" },
          timestampSeconds: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          detailedExplanation: {
            type: Type.STRING,
            description:
              "Rich Markdown explanation covering exact reasoning, examples, formulas (using $...$ or $$...$$), code snippets, and nuances taught in the video.",
          },
          keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
          visualMoment: {
            type: Type.OBJECT,
            description:
              "A specific timestamp where an important slide, diagram, demo, code, or chart appears on screen in the video.",
            properties: {
              timestamp: { type: Type.STRING },
              timestampSeconds: { type: Type.INTEGER },
              caption: { type: Type.STRING },
              whatIsShown: { type: Type.STRING },
            },
            required: ["timestamp", "timestampSeconds", "caption", "whatIsShown"],
          },
          diagram: diagramSchema,
          chart: chartSchema,
        },
        required: [
          "title",
          "timestamp",
          "timestampSeconds",
          "summary",
          "detailedExplanation",
          "keyTakeaways",
          "visualMoment",
        ],
      },
    },
    actionableTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
    quiz: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          answer: { type: Type.STRING },
          timestamp: { type: Type.STRING },
          timestampSeconds: { type: Type.INTEGER },
        },
        required: ["question", "answer", "timestamp", "timestampSeconds"],
      },
    },
  },
  required: [
    "executiveSummary",
    "context",
    "overallDiagram",
    "sections",
    "actionableTakeaways",
    "quiz",
  ],
};

interface RawGeminiNotes {
  executiveSummary: string;
  context: GeneratedNotes["context"];
  overallDiagram?: DiagramSpec;
  sections: Array<{
    title: string;
    timestamp: string;
    timestampSeconds: number;
    summary: string;
    detailedExplanation: string;
    keyTakeaways: string[];
    visualMoment?: {
      timestamp: string;
      timestampSeconds: number;
      caption: string;
      whatIsShown: string;
    };
    diagram?: DiagramSpec;
    chart?: {
      title: string;
      subtitle: string;
      chartType: "bar" | "line" | "area" | "pie";
      xAxisLabel?: string;
      yAxisLabel?: string;
      isEstimated?: boolean;
      series: Array<{ key: string; label: string }>;
      rows: Array<{
        category: string;
        values: Array<{ seriesKey: string; value: number }>;
      }>;
    };
  }>;
  actionableTakeaways: string[];
  quiz: GeneratedNotes["quiz"];
}

function normalizeChart(raw: RawGeminiNotes["sections"][number]["chart"]): ChartSpec | undefined {
  if (!raw || !raw.rows || raw.rows.length === 0 || !raw.series || raw.series.length === 0) {
    return undefined;
  }

  const data = raw.rows.map((row) => {
    const entry: Record<string, string | number> = { category: row.category };
    for (const v of row.values) {
      entry[v.seriesKey] = v.value;
    }
    return entry;
  });

  return {
    title: raw.title,
    subtitle: raw.subtitle,
    chartType: raw.chartType,
    xKey: "category",
    xAxisLabel: raw.xAxisLabel,
    yAxisLabel: raw.yAxisLabel,
    isEstimated: raw.isEstimated,
    series: raw.series,
    data,
  };
}

const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-4-neon"];

function isOverloadedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("capacity")
  );
}

async function withModelFallback<T>(
  primaryModel: string,
  fn: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  const modelsToTry = [primaryModel, ...FALLBACK_MODELS.filter((m) => m !== primaryModel)];

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const result = await fn(model);
      return { result, modelUsed: model };
    } catch (err) {
      const overloaded = isOverloadedError(err);
      const isLast = i === modelsToTry.length - 1;
      if (!overloaded || isLast) throw err;
      // Brief pause before trying next model
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  throw new Error("All models unavailable");
}

export async function generateNotesFromYouTube(params: {
  videoId: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  depth: NoteDepth;
  customFocus?: string;
  apiKey?: string;
  model?: string;
}): Promise<GeneratedNotes> {
  const ai = createClient(params.apiKey);
  const primaryModel = params.model?.trim() || DEFAULT_GEMINI_MODEL;
  const videoUrl = canonicalYouTubeUrl(params.videoId);

  const depthGuidance: Record<NoteDepth, string> = {
    comprehensive:
      "Create thorough, structured study notes covering every major concept, intuition, background context, worked examples, formulas, and comparisons explained in the video. Aim for 5 to 9 detailed sections.",
    technical:
      "Create an in-depth technical reference with exact terminology, architectural flows, equations/code blocks (in Markdown), trade-offs, edge cases, and system diagrams. Aim for 6 to 10 sections.",
    executive:
      "Create a crisp, high-signal executive brief focusing on the core thesis, strategic mental models, key metrics/comparisons, and actionable takeaways. Aim for 4 to 6 focused sections.",
  };

  const focusInstruction = params.customFocus?.trim()
    ? `\nUser's specific focus request: "${params.customFocus.trim()}". Emphasize this strongly while preserving full context.`
    : "";

  const prompt = `Watch and analyze both the audio narration and the on-screen visuals of this YouTube video (${params.title} by ${params.channelName}).

Your goal is to produce complete, self-contained, deeply educational notes with proper background context, clear explanations, diagrams, data graphs, and exact visual timestamps.

Requirements:
1. **Depth & Style**: ${depthGuidance[params.depth]}${focusInstruction}
2. **Context & Prerequisites**: Explain the foundational background needed so someone reading only these notes understands *why* each topic matters and how terms connect. Populate the glossary with key terms as actually used in the video.
3. **Visual Moments (for real screenshot extraction)**: For EVERY section, pick the single most informative ` + "`visualMoment`" + ` timestamp (in seconds and MM:SS) where a slide, chart, architecture diagram, code snippet, demonstration, or key visual is clearly visible on screen. Describe what is shown on screen.
4. **Mermaid Diagrams**:
   - Provide an ` + "`overallDiagram`" + ` mapping the entire video's big-picture architecture, workflow, or concept hierarchy.
   - Include a section-level ` + "`diagram`" + ` whenever a section explains a process, pipeline, architecture, decision tree, sequence of interactions, or concept hierarchy (aim for at least 2-3 section diagrams across the video).
   - Keep Mermaid syntax clean and valid (prefer ` + "`flowchart TD`" + ` or ` + "`flowchart LR`" + ` or ` + "`sequenceDiagram`" + ` or ` + "`mindmap`" + `). Always wrap node text containing spaces, punctuation, parentheses, or slashes in double quotes, e.g. ` + '`A["Step 1: Tokenize (BPE)"] --> B["Embed Vectors"]`' + `. Never include markdown code fences.
5. **Data Graphs / Charts**:
   - Whenever the video discusses benchmarks, statistics, timelines, growth curves, comparisons, percentages, or scaling behavior, include a ` + "`chart`" + ` object with real values from the video (` + "`isEstimated: false`" + `), or clearly marked conceptual/illustrative values (` + "`isEstimated: true`" + `) when the speaker explains a quantitative trend visually or qualitatively (e.g., latency vs throughput, cost vs accuracy). Aim for at least 1-3 informative data charts where applicable.
6. **Detailed Explanation**: Do NOT write shallow bullet summaries. Explain *how* and *why* concepts work the way the speaker explains them, preserving examples, analogies, step-by-step logic, and LaTeX math ($...$ / $$...$$) or code blocks where relevant.
7. **Active Recall Quiz**: Provide 3-5 thoughtful check-your-understanding questions with detailed answers and source timestamps.`;

  const { result: response, modelUsed } = await withModelFallback(primaryModel, (model) =>
    ai.models.generateContent({
      model,
      contents: [createPartFromUri(videoUrl, "video/mp4"), prompt],
      config: {
        responseMimeType: "application/json",
        responseSchema: notesResponseSchema,
        temperature: 0.3,
      },
    })
  );

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(text) as RawGeminiNotes;

  const sections: NoteSection[] = (parsed.sections || []).map((sec, idx) => {
    const secSeconds =
      typeof sec.timestampSeconds === "number" && sec.timestampSeconds >= 0
        ? Math.floor(sec.timestampSeconds)
        : parseTimestampToSeconds(sec.timestamp);

    const vmSec = sec.visualMoment
      ? typeof sec.visualMoment.timestampSeconds === "number" &&
        sec.visualMoment.timestampSeconds >= 0
        ? Math.floor(sec.visualMoment.timestampSeconds)
        : parseTimestampToSeconds(sec.visualMoment.timestamp)
      : secSeconds;

    return {
      id: `sec-${idx + 1}`,
      title: sec.title,
      timestamp: sec.timestamp || formatTimestamp(secSeconds),
      timestampSeconds: secSeconds,
      summary: sec.summary,
      detailedExplanation: sec.detailedExplanation,
      keyTakeaways: sec.keyTakeaways || [],
      visualMoment: sec.visualMoment
        ? {
            timestamp: sec.visualMoment.timestamp || formatTimestamp(vmSec),
            timestampSeconds: vmSec,
            caption: sec.visualMoment.caption,
            whatIsShown: sec.visualMoment.whatIsShown,
          }
        : undefined,
      diagram: sec.diagram,
      chart: normalizeChart(sec.chart),
    };
  });

  return {
    id: `${params.videoId}_${Date.now()}`,
    createdAt: new Date().toISOString(),
    depth: params.depth,
    modelUsed: modelUsed,
    video: {
      videoId: params.videoId,
      url: videoUrl,
      title: params.title,
      channelName: params.channelName,
      thumbnailUrl: params.thumbnailUrl,
    },
    executiveSummary: parsed.executiveSummary,
    context: parsed.context,
    overallDiagram: parsed.overallDiagram,
    sections,
    actionableTakeaways: parsed.actionableTakeaways || [],
    quiz: (parsed.quiz || []).map((q) => ({
      ...q,
      timestampSeconds:
        typeof q.timestampSeconds === "number"
          ? q.timestampSeconds
          : parseTimestampToSeconds(q.timestamp),
    })),
  };
}

export async function askFollowUpAboutVideo(params: {
  videoUrl: string;
  notesContext?: unknown;
  history: ChatMessage[];
  question: string;
  apiKey?: string;
  model?: string;
}): Promise<string> {
  const ai = createClient(params.apiKey);
  const primaryModel = params.model?.trim() || DEFAULT_GEMINI_MODEL;

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");

  const prompt = `You are a helpful tutor answering a follow-up question about this YouTube video.
Use both the actual video content and the generated study notes below. Cite timestamps (e.g. [4:12]) whenever helpful. Format your answer in clean Markdown (with LaTeX $...$ if mathematical).

Generated Notes Context:
${JSON.stringify(params.notesContext)}

Recent Conversation:
${historyText}

User's Question: ${params.question}`;

  const { result: response } = await withModelFallback(primaryModel, (model) =>
    ai.models.generateContent({
      model,
      contents: [createPartFromUri(params.videoUrl, "video/mp4"), prompt],
      config: {
        temperature: 0.35,
      },
    })
  );

  return response.text || "I could not generate an answer for that question.";
}
