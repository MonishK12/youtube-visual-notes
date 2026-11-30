export type NoteDepth = "comprehensive" | "technical" | "executive";

export interface GlossaryItem {
  term: string;
  definition: string;
  contextInVideo: string;
}

export interface VisualMoment {
  timestamp: string;
  timestampSeconds: number;
  caption: string;
  whatIsShown: string;
  imageUrl?: string;
  fallbackImageUrl?: string;
}

export interface DiagramSpec {
  title: string;
  caption: string;
  diagramType: "flowchart" | "sequence" | "mindmap" | "state" | "class" | "er";
  mermaidCode: string;
}

export interface ChartSeries {
  key: string;
  label: string;
  color?: string;
}

export interface ChartSpec {
  title: string;
  subtitle: string;
  chartType: "bar" | "line" | "area" | "pie";
  xKey: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  isEstimated?: boolean;
  series: ChartSeries[];
  data: Array<Record<string, string | number>>;
}

export interface NoteSection {
  id: string;
  title: string;
  timestamp: string;
  timestampSeconds: number;
  summary: string;
  detailedExplanation: string;
  keyTakeaways: string[];
  visualMoment?: VisualMoment;
  diagram?: DiagramSpec;
  chart?: ChartSpec;
}

export interface QuizQuestion {
  question: string;
  answer: string;
  timestamp: string;
  timestampSeconds: number;
}

export interface VideoMetadata {
  videoId: string;
  url: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  durationFormatted?: string;
}

export interface GeneratedNotes {
  id: string;
  createdAt: string;
  depth: NoteDepth;
  modelUsed: string;
  video: VideoMetadata;
  executiveSummary: string;
  context: {
    topicDomain: string;
    targetAudience: string;
    prerequisites: string[];
    coreThesis: string;
    glossary: GlossaryItem[];
  };
  overallDiagram?: DiagramSpec;
  sections: NoteSection[];
  actionableTakeaways: string[];
  quiz: QuizQuestion[];
  frameExtractionStatus?: {
    method: "ffmpeg-keyframe" | "thumbnail-fallback" | "pending" | "none";
    extractedCount: number;
    message?: string;
  };
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
