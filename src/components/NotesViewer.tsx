"use client";

import React, { useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Maximize2,
  MessageSquare,
  Printer,
  Sparkles,
  X,
} from "lucide-react";
import type { GeneratedNotes } from "@/lib/types";
import { notesToMarkdown } from "@/lib/markdown-export";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { MermaidDiagram } from "./MermaidDiagram";
import { DataChart } from "./DataChart";
import { VideoAskDrawer } from "./VideoAskDrawer";

interface NotesViewerProps {
  notes: GeneratedNotes;
  apiKey?: string;
}

export function NotesViewer({ notes, apiKey }: NotesViewerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    caption: string;
    timestamp: string;
    whatIsShown: string;
  } | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [openQuizIdx, setOpenQuizIdx] = useState<Record<number, boolean>>({});

  const seekToVideo = (seconds: number) => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "seekTo", args: [seconds, true] }),
      "*"
    );
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: "command", func: "playVideo", args: [] }),
      "*"
    );
  };

  const handleDownloadMarkdown = () => {
    const md = notesToMarkdown(notes);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeTitle = notes.video.title
      .replace(/[^a-z0-9-_]+/gi, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase();
    a.href = url;
    a.download = `${safeTitle || notes.video.videoId}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="print-container space-y-6">
      {/* Header & Action Bar */}
      <div className="print-card rounded-2xl border border-slate-800 bg-[#111622] p-5 md:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-500/15 px-2.5 py-1 font-medium text-indigo-300 border border-indigo-500/30">
                {notes.context.topicDomain}
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-slate-300 border border-slate-700 capitalize">
                {notes.depth} notes
              </span>
              <span className="rounded-full bg-slate-800 px-2.5 py-1 text-slate-400 border border-slate-700">
                {notes.modelUsed}
              </span>
              {notes.frameExtractionStatus && (
                <span
                  className={`rounded-full px-2.5 py-1 border ${
                    notes.frameExtractionStatus.method === "ffmpeg-keyframe"
                      ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-300 border-amber-500/30"
                  }`}
                >
                  {notes.frameExtractionStatus.method === "ffmpeg-keyframe"
                    ? `${notes.frameExtractionStatus.extractedCount} keyframes captured`
                    : "YouTube preview frames"}
                </span>
              )}
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-slate-50 leading-snug">
              {notes.video.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span>By {notes.video.channelName}</span>
              <a
                href={notes.video.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
              >
                Watch on YouTube <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/20"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Ask AI
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Export .md
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        {notes.frameExtractionStatus?.message && (
          <p className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {notes.frameExtractionStatus.message}
          </p>
        )}
      </div>

      {/* Main Grid: Sticky Player + TOC on Left/Top, Content on Right */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Sidebar: Video Player + Outline */}
        <aside className="no-print xl:col-span-4 space-y-4">
          <div className="xl:sticky xl:top-4 space-y-4">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-xl">
              <div className="aspect-video w-full">
                <iframe
                  ref={iframeRef}
                  src={`https://www.youtube.com/embed/${notes.video.videoId}?enablejsapi=1&rel=0`}
                  title={notes.video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            </div>

            {/* Outline */}
            <div className="rounded-2xl border border-slate-800 bg-[#111622] p-4">
              <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Layers className="h-3.5 w-3.5 text-indigo-400" />
                Video Outline & Jumps
              </h3>
              <nav className="max-h-[45vh] overflow-y-auto space-y-1 pr-1">
                <a
                  href="#context"
                  className="block rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
                >
                  Context & Glossary
                </a>
                {notes.overallDiagram && (
                  <a
                    href="#big-picture"
                    className="block rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
                  >
                    Big Picture Map
                  </a>
                )}
                {notes.sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 hover:bg-slate-800/80 transition group"
                  >
                    <a
                      href={`#section-${sec.id}`}
                      className="text-xs text-slate-300 group-hover:text-white truncate flex-1"
                    >
                      {idx + 1}. {sec.title}
                    </a>
                    <button
                      type="button"
                      onClick={() => seekToVideo(sec.timestampSeconds)}
                      title={`Jump video to ${sec.timestamp}`}
                      className="shrink-0 rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300 hover:bg-indigo-500/30"
                    >
                      {sec.timestamp}
                    </button>
                  </div>
                ))}
                {notes.quiz.length > 0 && (
                  <a
                    href="#quiz"
                    className="block rounded-lg px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800/80 hover:text-white transition"
                  >
                    Active Recall Quiz ({notes.quiz.length})
                  </a>
                )}
              </nav>
            </div>
          </div>
        </aside>

        {/* Main Notes Column */}
        <div className="xl:col-span-8 space-y-6">
          {/* Executive Summary & Context */}
          <section
            id="context"
            className="print-card rounded-2xl border border-slate-800 bg-[#111622] p-5 md:p-6 space-y-5"
          >
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-slate-50">
                Executive Summary & Background Context
              </h2>
            </div>

            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-sm leading-relaxed text-slate-200">
              {notes.executiveSummary}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Core Thesis
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {notes.context.coreThesis}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Audience & Prerequisites
                </div>
                <p className="text-xs text-slate-300 mb-2">{notes.context.targetAudience}</p>
                {notes.context.prerequisites.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {notes.context.prerequisites.map((pre, i) => (
                      <span
                        key={i}
                        className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300 border border-slate-700"
                      >
                        {pre}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {notes.context.glossary.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-200">
                  Key Concepts & Terminology
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {notes.context.glossary.map((g, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-800 bg-slate-900/40 p-3.5"
                    >
                      <div className="text-sm font-semibold text-indigo-300">{g.term}</div>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">{g.definition}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400 italic">
                        In video: {g.contextInVideo}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Overall Concept Diagram */}
          {notes.overallDiagram && (
            <section id="big-picture" className="space-y-2">
              <MermaidDiagram diagram={notes.overallDiagram} />
            </section>
          )}

          {/* Detailed Sections */}
          <div className="space-y-6">
            {notes.sections.map((section, idx) => {
              const frameSrc =
                section.visualMoment?.imageUrl || section.visualMoment?.fallbackImageUrl;

              return (
                <article
                  key={section.id}
                  id={`section-${section.id}`}
                  className="print-card rounded-2xl border border-slate-800 bg-[#111622] p-5 md:p-6 space-y-5"
                >
                  {/* Section Title Row */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                          {idx + 1}
                        </span>
                        <h2 className="text-lg font-semibold text-slate-50">{section.title}</h2>
                      </div>
                      <p className="text-sm text-slate-400">{section.summary}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => seekToVideo(section.timestampSeconds)}
                      className="no-print inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 font-mono text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {section.timestamp}
                    </button>
                  </div>

                  {/* Captured Video Keyframe / Image */}
                  {section.visualMoment && frameSrc && (
                    <div className="rounded-xl border border-slate-800 bg-[#0b0f18] overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2 text-xs text-slate-400">
                        <div className="flex items-center gap-2">
                          <ImageIcon className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="font-medium text-slate-200">
                            Video Visual @ {section.visualMoment.timestamp}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: frameSrc,
                              caption: section.visualMoment!.caption,
                              timestamp: section.visualMoment!.timestamp,
                              whatIsShown: section.visualMoment!.whatIsShown,
                            })
                          }
                          className="no-print inline-flex items-center gap-1 text-slate-400 hover:text-slate-200"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          Expand
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-5">
                        <div
                          className="md:col-span-3 bg-black cursor-pointer group relative"
                          onClick={() =>
                            setLightboxImage({
                              src: frameSrc,
                              caption: section.visualMoment!.caption,
                              timestamp: section.visualMoment!.timestamp,
                              whatIsShown: section.visualMoment!.whatIsShown,
                            })
                          }
                        >
                          <img
                            src={frameSrc}
                            alt={section.visualMoment.caption}
                            className="w-full h-56 md:h-full object-cover group-hover:opacity-90 transition"
                          />
                        </div>
                        <div className="md:col-span-2 p-4 flex flex-col justify-between gap-3 bg-slate-900/40">
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-slate-200">
                              {section.visualMoment.caption}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              {section.visualMoment.whatIsShown}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              seekToVideo(section.visualMoment!.timestampSeconds)
                            }
                            className="no-print self-start rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-indigo-300 hover:bg-slate-700 transition"
                          >
                            Play from {section.visualMoment.timestamp}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Detailed Explanation */}
                  <MarkdownRenderer content={section.detailedExplanation} />

                  {/* Key Takeaways */}
                  {section.keyTakeaways.length > 0 && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Key Takeaways
                      </div>
                      <ul className="space-y-1.5">
                        {section.keyTakeaways.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-200">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Section Diagram */}
                  {section.diagram && <MermaidDiagram diagram={section.diagram} />}

                  {/* Section Data Graph */}
                  {section.chart && <DataChart chart={section.chart} />}
                </article>
              );
            })}
          </div>

          {/* Actionable Takeaways */}
          {notes.actionableTakeaways.length > 0 && (
            <section className="print-card rounded-2xl border border-slate-800 bg-[#111622] p-5 md:p-6 space-y-3">
              <h2 className="text-lg font-semibold text-slate-50">Actionable Takeaways</h2>
              <ul className="space-y-2">
                {notes.actionableTakeaways.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-400 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Active Recall Quiz */}
          {notes.quiz.length > 0 && (
            <section
              id="quiz"
              className="print-card rounded-2xl border border-slate-800 bg-[#111622] p-5 md:p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-cyan-400" />
                <h2 className="text-lg font-semibold text-slate-50">Active Recall Check</h2>
              </div>
              <div className="space-y-3">
                {notes.quiz.map((q, idx) => {
                  const open = !!openQuizIdx[idx];
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenQuizIdx((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60 transition"
                      >
                        <span>
                          Q{idx + 1}. {q.question}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-slate-400">
                            {q.timestamp}
                          </span>
                          {open ? (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </button>
                      {open && (
                        <div className="border-t border-slate-800 bg-slate-950/50 px-4 py-3 text-sm text-slate-300">
                          <MarkdownRenderer content={q.answer} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Video Screenshots */}
      {lightboxImage && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-4xl w-full rounded-2xl border border-slate-700 bg-[#0d111a] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  {lightboxImage.caption} ({lightboxImage.timestamp})
                </div>
                <div className="text-xs text-slate-400">{lightboxImage.whatIsShown}</div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-black flex justify-center">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.caption}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      <VideoAskDrawer
        notes={notes}
        apiKey={apiKey}
        isOpen={askOpen}
        onClose={() => setAskOpen(false)}
      />
    </div>
  );
}
