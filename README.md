# TubeNotes Studio

Generate rich, context-aware study notes from any YouTube video—complete with background context, step-by-step explanations, extracted video keyframes, Mermaid conceptual diagrams, interactive Recharts data graphs, LaTeX math, active recall quizzes, and Markdown/PDF export.

## Features

- **Native Multimodal Video Analysis (Gemini API)**: Analyzes both spoken narration and on-screen visuals directly from YouTube URLs using `@google/genai` (`gemini-4-hydrogen` by default).
- **Real Video Keyframe Capture**: Uses `yt-dlp-wrap` + `ffmpeg-static` to seek and capture actual screenshots from the video at the exact timestamps of key slides, demos, and diagrams (with automatic YouTube preview frame fallback if stream extraction is restricted).
- **Graphs & Diagrams**:
  - **Mermaid.js Diagrams** (Flowcharts, Sequence Diagrams, Mindmaps, State Diagrams) with zoom and source copy.
  - **Interactive Data Graphs** (Bar, Line, Area, Pie via Recharts) for metrics, benchmarks, timelines, and scaling behavior.
- **Rich Explanations & Math**: Markdown + GitHub-Flavored tables + syntax-friendly code blocks + KaTeX LaTeX formulas.
- **Interactive Video Jumps & Follow-Up Q&A**: Click any timestamp to jump the embedded YouTube player directly to that moment, or ask follow-up questions in the AI drawer.
- **Local Library & Exports**: Notes are saved locally under `.data/notes/` and can be exported to `.md` or printed cleanly to PDF.

## Setup

1. Install dependencies (already installed if scaffolded):
   ```bash
   npm install
   ```

2. Configure your Gemini API key:
   - Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY=...`, **or**
   - Enter your key directly in the **API & Model** settings bar in the web UI.

3. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
