import type { GeneratedNotes } from "./types";

export const SAMPLE_NOTES: GeneratedNotes = {
  id: "sample_attention_demo",
  createdAt: "2026-11-30T17:00:00.000Z",
  depth: "comprehensive",
  modelUsed: "gemini-4-hydrogen",
  video: {
    videoId: "eMlx5fFNoYc",
    url: "https://www.youtube.com/watch?v=eMlx5fFNoYc",
    title: "Attention in transformers, visually explained (Sample Preview)",
    channelName: "3Blue1Brown",
    thumbnailUrl: "https://i.ytimg.com/vi/eMlx5fFNoYc/hqdefault.jpg",
  },
  executiveSummary:
    "This sample note demonstrates how TubeNotes Studio transforms a YouTube lecture into structured study material: background context and terminology, clickable video timestamps, captured keyframes, Mermaid architecture diagrams, interactive data graphs, LaTeX math, and active recall questions.",
  context: {
    topicDomain: "Machine Learning & Deep Learning",
    targetAudience: "Engineers, students, and researchers learning Transformer internals",
    prerequisites: ["Dot products & cosine similarity", "Matrix multiplication", "Softmax normalization"],
    coreThesis:
      "Self-attention allows every token in a sequence to dynamically query and blend contextual information from every other token in parallel, turning static word embeddings into context-aware representations.",
    glossary: [
      {
        term: "Query (Q), Key (K), Value (V)",
        definition: "Three learned linear projections of each token embedding used to compute relevance scores and retrieve weighted updates.",
        contextInVideo: "Analogy: Queries ask 'who modifies me?', Keys advertise 'what I contain', Values carry the update vector.",
      },
      {
        term: "Scaled Dot-Product Attention",
        definition: "Computing softmax((QK^T) / sqrt(d_k))V to produce context-aware weighted sums.",
        contextInVideo: "Dividing by sqrt(d_k) keeps dot products from pushing softmax into vanishing gradients.",
      },
    ],
  },
  overallDiagram: {
    title: "End-to-End Single Attention Head Flow",
    caption: "How input embeddings flow through Q/K/V projections, masking, softmax weights, and value aggregation.",
    diagramType: "flowchart",
    mermaidCode: `flowchart LR
  X["Token Embeddings (X)"] --> Q["Query Projection (Wq)"]
  X --> K["Key Projection (Wk)"]
  X --> V["Value Projection (Wv)"]
  Q --> Score["Scaled Dot Product (Q·Kᵀ / √dk)"]
  K --> Score
  Score --> Mask["Causal Mask (-∞ future)"]
  Mask --> Softmax["Softmax Attention Matrix"]
  Softmax --> Blend["Weighted Sum (Weights × V)"]
  V --> Blend
  Blend --> Out["Residual Update (X + ΔX)"]`,
  },
  sections: [
    {
      id: "sec-1",
      title: "Why Static Embeddings Need Context",
      timestamp: "1:15",
      timestampSeconds: 75,
      summary: "Identical words like 'mole' start with the exact same embedding vector before attention shifts them based on surrounding words.",
      detailedExplanation:
        "A token embedding table assigns a single fixed vector to each vocabulary item. However, natural language is ambiguous: the word **mole** means completely different things in *'a mole in chemistry'* vs *'a mole digging underground'*.\n\nAttention resolves this by letting surrounding context tokens nudge the embedding vector into a refined direction in high-dimensional space:\n\n$$\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$$",
      keyTakeaways: [
        "Initial embeddings capture dictionary meaning without sentence context.",
        "Attention layers compute additive vector updates (ΔE) that disambiguate meaning.",
      ],
      visualMoment: {
        timestamp: "1:42",
        timestampSeconds: 102,
        caption: "Embedding space shift for ambiguous words",
        whatIsShown: "3D vector visualization showing a word embedding nudged toward its contextual meaning.",
        fallbackImageUrl: "https://i.ytimg.com/vi/eMlx5fFNoYc/hq1.jpg",
      },
      diagram: {
        title: "Contextual Disambiguation Step",
        caption: "Neighboring tokens shift the base vector into a specific semantic region.",
        diagramType: "sequence",
        mermaidCode: `sequenceDiagram
  participant Token as "Target Token ('mole')"
  participant Ctx as "Context ('chemistry', 'Avogadro')"
  Token->>Ctx: "Send Query vector Q"
  Ctx-->>Token: "Match Keys K (high dot product)"
  Ctx-->>Token: "Deliver Value vector V (chemistry meaning)"
  Token->>Token: "Update embedding: E_new = E_old + ΔE"`,
      },
    },
    {
      id: "sec-2",
      title: "Scaling & Multi-Head Attention Trade-offs",
      timestamp: "11:20",
      timestampSeconds: 680,
      summary: "Running multiple attention heads in parallel lets the model track syntax, coreference, and semantic roles simultaneously.",
      detailedExplanation:
        "Instead of a single massive attention pattern, Transformers split the embedding dimension across $h$ independent heads. Each head learns its own $W_Q, W_K, W_V$ matrices, enabling specialization—one head might track adjectives modifying nouns, while another links pronouns to their antecedents.\n\nNotice also the quadratic memory/compute scaling: as context length $N$ grows, the $N \\times N$ attention matrix grows as $O(N^2)$.",
      keyTakeaways: [
        "Multi-head attention captures multiple relationship types in parallel.",
        "Attention computation scales quadratically with sequence length O(N²).",
      ],
      visualMoment: {
        timestamp: "12:05",
        timestampSeconds: 725,
        caption: "Attention matrix grid across sequence tokens",
        whatIsShown: "Causal lower-triangular attention weight grid illustrating masked future tokens.",
        fallbackImageUrl: "https://i.ytimg.com/vi/eMlx5fFNoYc/hq2.jpg",
      },
      chart: {
        title: "Attention Matrix Operations vs Sequence Length",
        subtitle: "Relative number of query-key pairwise comparisons (N²) as context window grows",
        chartType: "area",
        xKey: "category",
        xAxisLabel: "Sequence Length (tokens)",
        yAxisLabel: "Pairwise Pairs (Millions)",
        isEstimated: false,
        series: [{ key: "pairsM", label: "Q·K Pairs (Millions)", color: "#22d3ee" }],
        data: [
          { category: "512", pairsM: 0.26 },
          { category: "1024", pairsM: 1.05 },
          { category: "2048", pairsM: 4.19 },
          { category: "4096", pairsM: 16.78 },
          { category: "8192", pairsM: 67.11 },
        ],
      },
    },
  ],
  actionableTakeaways: [
    "Paste any real YouTube URL above and configure GEMINI_API_KEY to generate full custom notes with actual extracted video frames.",
    "Use the Export .md or Print / PDF buttons in the top-right to save notes offline.",
  ],
  quiz: [
    {
      question: "Why do we divide the Q·Kᵀ dot product by √d_k before applying softmax?",
      answer:
        "As embedding dimension d_k grows, dot products grow in variance, pushing softmax into saturated regions with near-zero gradients. Dividing by √d_k keeps variance near 1.",
      timestamp: "9:40",
      timestampSeconds: 580,
    },
  ],
  frameExtractionStatus: {
    method: "thumbnail-fallback",
    extractedCount: 0,
    message: "Preview mode active — generate from a YouTube URL to extract real video keyframes with ffmpeg.",
  },
};
