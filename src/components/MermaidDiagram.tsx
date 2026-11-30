"use client";

import React, { useEffect, useId, useState } from "react";
import { Code2, Copy, Check, ZoomIn, ZoomOut, RotateCcw, AlertTriangle } from "lucide-react";
import type { DiagramSpec } from "@/lib/types";

function cleanMermaidCode(raw: string): string {
  let code = raw.trim();
  // Strip accidental markdown fences
  code = code.replace(/^```(?:mermaid)?\s*/i, "").replace(/```\s*$/i, "").trim();
  return code;
}

export function MermaidDiagram({ diagram }: { diagram: DiagramSpec }) {
  const reactId = useId().replace(/:/g, "_");
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [scale, setScale] = useState(1);

  const cleaned = cleanMermaidCode(diagram.mermaidCode);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "loose",
          fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
          themeVariables: {
            primaryColor: "#312e81",
            primaryTextColor: "#f8fafc",
            primaryBorderColor: "#6366f1",
            lineColor: "#818cf8",
            secondaryColor: "#1e293b",
            tertiaryColor: "#0f172a",
            background: "#0f141e",
            mainBkg: "#172033",
            nodeBorder: "#6366f1",
            clusterBkg: "#111827",
            titleColor: "#f8fafc",
          },
        });

        const renderId = `mermaid_${reactId}_${Date.now()}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, cleaned);
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to render diagram");
          setSvg("");
        }
      }
    }

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [cleaned, reactId]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(cleaned);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="print-card rounded-xl border border-indigo-500/25 bg-[#0f141e] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/60 px-4 py-2.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-indigo-300 border border-indigo-500/30">
              {diagram.diagramType} diagram
            </span>
            <h4 className="text-sm font-semibold text-slate-100">{diagram.title}</h4>
          </div>
          {diagram.caption && (
            <p className="mt-0.5 text-xs text-slate-400">{diagram.caption}</p>
          )}
        </div>

        <div className="no-print flex items-center gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            title="Zoom out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            title="Reset zoom"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.8, +(s + 0.15).toFixed(2)))}
            title="Zoom in"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 transition"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showCode ? "Diagram" : "Code"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      <div className="p-4">
        {showCode || error ? (
          <div>
            {error && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Diagram syntax fallback ({error})</span>
              </div>
            )}
            <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090d14] p-3 text-xs text-slate-300">
              <code>{cleaned}</code>
            </pre>
          </div>
        ) : (
          <div className="overflow-x-auto flex justify-center py-2">
            <div
              style={{ transform: `scale(${scale})`, transformOrigin: "top center" }}
              className="transition-transform duration-150 [&_svg]:max-w-full [&_svg]:h-auto"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
