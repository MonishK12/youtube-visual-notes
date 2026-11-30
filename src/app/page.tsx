"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Eye,
  Film,
  History,
  KeyRound,
  Loader2,
  Settings2,
  Sparkles,
  Trash2,
  Youtube,
} from "lucide-react";
import type { GeneratedNotes, NoteDepth, VideoMetadata } from "@/lib/types";
import { SAMPLE_NOTES } from "@/lib/sample-notes";
import { NotesViewer } from "@/components/NotesViewer";

interface HistorySummary {
  id: string;
  createdAt: string;
  depth: NoteDepth;
  modelUsed: string;
  video: VideoMetadata;
  sectionCount: number;
}

const PROGRESS_STAGES = [
  "Connecting to Gemini multimodal video understanding...",
  "Analyzing spoken explanations, slides, and on-screen visuals...",
  "Structuring context, Mermaid diagrams, and data graphs...",
  "Capturing video keyframes at key timestamps...",
];

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [depth, setDepth] = useState<NoteDepth>("comprehensive");
  const [customFocus, setCustomFocus] = useState("");
  const [extractFrames, setExtractFrames] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gemini-4-hydrogen");
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [loading, setLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [activeNotes, setActiveNotes] = useState<GeneratedNotes | null>(null);
  const [history, setHistory] = useState<HistorySummary[]>([]);
  const [loadingHistoryId, setLoadingHistoryId] = useState<string | null>(null);

  useEffect(() => {
    const savedKey = localStorage.getItem("tubenotes_gemini_key");
    if (savedKey) setApiKey(savedKey);

    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { hasServerKey?: boolean; defaultModel?: string }) => {
        setHasServerKey(Boolean(d.hasServerKey));
        if (d.defaultModel) setModel(d.defaultModel);
      })
      .catch(() => setHasServerKey(false));

    refreshHistory();
  }, []);

  useEffect(() => {
    if (!loading) {
      setStageIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setStageIdx((prev) => (prev < PROGRESS_STAGES.length - 1 ? prev + 1 : prev));
    }, 5500);
    return () => clearInterval(timer);
  }, [loading]);

  const refreshHistory = async () => {
    try {
      const res = await fetch("/api/history");
      if (!res.ok) return;
      const data = (await res.json()) as { items?: HistorySummary[] };
      setHistory(data.items || []);
    } catch {
      // ignore
    }
  };

  const handleSaveApiKey = (val: string) => {
    setApiKey(val);
    if (val.trim()) {
      localStorage.setItem("tubenotes_gemini_key", val.trim());
    } else {
      localStorage.removeItem("tubenotes_gemini_key");
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || loading) return;

    if (!hasServerKey && !apiKey.trim()) {
      setShowSettings(true);
      setError("Please provide your GEMINI_API_KEY in Settings (or set GEMINI_API_KEY in .env.local).");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          depth,
          customFocus: customFocus.trim() || undefined,
          apiKey: apiKey.trim() || undefined,
          model,
          extractFrames,
        }),
      });

      const data = (await res.json()) as { notes?: GeneratedNotes; error?: string };
      if (!res.ok || !data.notes) {
        throw new Error(data.error || "Failed to generate notes");
      }

      setActiveNotes(data.notes);
      refreshHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadHistory = async (id: string) => {
    setLoadingHistoryId(id);
    setError(null);
    try {
      const res = await fetch(`/api/history/${encodeURIComponent(id)}`);
      const data = (await res.json()) as { notes?: GeneratedNotes; error?: string };
      if (!res.ok || !data.notes) {
        throw new Error(data.error || "Could not load saved notes");
      }
      setActiveNotes(data.notes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load note");
    } finally {
      setLoadingHistoryId(null);
    }
  };

  const handleDeleteHistory = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await fetch(`/api/history/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (activeNotes?.id === id) {
      setActiveNotes(null);
    }
    refreshHistory();
  };

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b0e14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveNotes(null)}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-lg shadow-indigo-500/20">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">
                TubeNotes Studio
              </div>
              <div className="text-[11px] text-slate-400">
                Visual AI Notes · Graphs · Diagrams · Keyframes
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveNotes(SAMPLE_NOTES)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-indigo-500/50 hover:text-white transition"
            >
              <Eye className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Preview Sample</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                hasServerKey || apiKey.trim()
                  ? "border-slate-700/80 bg-slate-900 text-slate-200 hover:border-slate-600"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-200"
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>API & Model</span>
              {(hasServerKey || apiKey.trim()) && (
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Settings Bar */}
        {showSettings && (
          <div className="border-t border-slate-800 bg-[#0e131d] px-4 py-4 sm:px-6">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
                  Gemini API Key {hasServerKey ? "(Server .env detected)" : "(Required)"}
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => handleSaveApiKey(e.target.value)}
                  placeholder={
                    hasServerKey
                      ? "Using server GEMINI_API_KEY (optional override)"
                      : "Paste AIza... Gemini API key"
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Gemini Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen (Recommended · Balanced Multimodal)</option>
                  <option value="gemini-4-neon">gemini-4-neon (Complex Reasoning)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast · Use if 503 error)</option>
                </select>
              </div>

              <div className="flex items-end">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-[11px] text-slate-400 w-full">
                  {hasServerKey ? (
                    <span className="flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Server GEMINI_API_KEY is active.
                    </span>
                  ) : (
                    <span>
                      Your key is stored only in your browser&apos;s localStorage and sent per request.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-8">
        {/* Generator Form Card */}
        <section className="no-print rounded-2xl border border-slate-800 bg-gradient-to-b from-[#121826] to-[#0e131e] p-5 md:p-7 shadow-2xl">
          <div className="max-w-3xl space-y-2 mb-5">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Turn any YouTube video into deep, visual study notes
            </h1>
            <p className="text-sm text-slate-400">
              Extracts background context, step-by-step explanations, actual video keyframes,
              Mermaid concept diagrams, and interactive data graphs.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="space-y-4">
            <div className="flex flex-col gap-3 md:flex-row">
              <div className="relative flex-1">
                <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-rose-400" />
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Paste YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-3 pl-11 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !url.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg shadow-indigo-600/25 shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Notes
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
              <div className="md:col-span-5 flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "comprehensive", label: "Comprehensive Guide" },
                    { id: "technical", label: "Technical Deep Dive" },
                    { id: "executive", label: "Executive Brief" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDepth(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                      depth === opt.id
                        ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                        : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="md:col-span-4">
                <input
                  type="text"
                  value={customFocus}
                  onChange={(e) => setCustomFocus(e.target.value)}
                  placeholder="Optional focus (e.g. math derivations, system design)"
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <label className="md:col-span-3 flex items-center gap-2 cursor-pointer text-xs text-slate-300 select-none md:justify-end">
                <input
                  type="checkbox"
                  checked={extractFrames}
                  onChange={(e) => setExtractFrames(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
                <Film className="h-3.5 w-3.5 text-emerald-400" />
                <span>Capture video keyframes</span>
              </label>
            </div>
          </form>

          {/* Loading Progress */}
          {loading && (
            <div className="mt-5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-medium text-indigo-200">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                <span>{PROGRESS_STAGES[stageIdx]}</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PROGRESS_STAGES.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      idx <= stageIdx ? "bg-indigo-500" : "bg-slate-800"
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
              <div>{error}</div>
            </div>
          )}
        </section>

        {/* Active Notes OR Empty State + History */}
        {activeNotes ? (
          <NotesViewer notes={activeNotes} apiKey={apiKey.trim() || undefined} />
        ) : (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-slate-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Saved Notes Library
                </h2>
              </div>
              {history.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveNotes(SAMPLE_NOTES)}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  Open interactive sample notes →
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 bg-[#0e131d] p-10 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 border border-slate-800 text-indigo-400">
                  <Youtube className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-200">
                  No generated notes yet
                </h3>
                <p className="mx-auto max-w-md text-xs text-slate-400 leading-relaxed">
                  Paste any educational, technical, or lecture YouTube URL above to generate
                  context-rich notes with diagrams, charts, and extracted video snapshots—or
                  preview the interactive sample first.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveNotes(SAMPLE_NOTES)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 transition"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Sample Visual Notes
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleLoadHistory(item.id)}
                    className="group cursor-pointer rounded-2xl border border-slate-800 bg-[#111622] overflow-hidden hover:border-indigo-500/50 transition"
                  >
                    <div className="relative aspect-video bg-black overflow-hidden">
                      <img
                        src={item.video.thumbnailUrl}
                        alt={item.video.title}
                        className="h-full w-full object-cover group-hover:scale-[1.02] transition duration-300"
                      />
                      <div className="absolute top-2 right-2 flex items-center gap-1">
                        <span className="rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-slate-200 capitalize backdrop-blur-sm">
                          {item.depth}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteHistory(e, item.id)}
                          title="Delete saved notes"
                          className="rounded-md bg-black/75 p-1 text-slate-300 hover:bg-rose-600 hover:text-white transition"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <h3 className="text-sm font-semibold text-slate-100 line-clamp-2 group-hover:text-indigo-300 transition">
                        {item.video.title}
                      </h3>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="truncate">{item.video.channelName}</span>
                        <span>{item.sectionCount} sections</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {loadingHistoryId === item.id
                          ? "Loading..."
                          : new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
