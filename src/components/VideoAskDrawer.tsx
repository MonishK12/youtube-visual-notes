"use client";

import React, { useState } from "react";
import { Send, Sparkles, X, Loader2 } from "lucide-react";
import type { ChatMessage, GeneratedNotes } from "@/lib/types";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface VideoAskDrawerProps {
  notes: GeneratedNotes;
  apiKey?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function VideoAskDrawer({ notes, apiKey, isOpen, onClose }: VideoAskDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: question }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoUrl: notes.video.url,
          notesContext: {
            title: notes.video.title,
            executiveSummary: notes.executiveSummary,
            sections: notes.sections.map((s) => ({
              timestamp: s.timestamp,
              title: s.title,
              summary: s.summary,
              detailedExplanation: s.detailedExplanation,
            })),
          },
          history: nextMessages,
          question,
          apiKey: apiKey || undefined,
          model: notes.modelUsed,
        }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || "Failed to get answer");
      }
      setMessages([...nextMessages, { role: "assistant", content: data.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-800 bg-[#0d111a] shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-400" />
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Ask About This Video</h3>
            <p className="text-[11px] text-slate-400 truncate max-w-[260px]">{notes.video.title}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400 space-y-2">
            <p className="font-medium text-slate-200">Ask follow-up questions with full video context:</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                "Explain the hardest part in simpler terms",
                "Give me a concrete real-world example",
                "What assumptions or edge cases were skipped?",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setInput(suggestion)}
                  className="rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-left text-[11px] text-slate-300 hover:border-indigo-500/50 hover:text-indigo-200 transition"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`rounded-xl p-3.5 text-sm ${
              msg.role === "user"
                ? "ml-8 bg-indigo-600/20 border border-indigo-500/30 text-slate-100"
                : "mr-4 bg-slate-900/80 border border-slate-800 text-slate-200"
            }`}
          >
            {msg.role === "user" ? (
              <p>{msg.content}</p>
            ) : (
              <MarkdownRenderer content={msg.content} />
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
            <span>Thinking with video context...</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      <form onSubmit={handleAsk} className="border-t border-slate-800 p-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about the video..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
