"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { askAssistant } from "@/app/assistant-actions";
import { useDashboard } from "@/components/DashboardProvider";
import { ArrowUp, Loader2 } from "lucide-react";

const SUGGESTIONS = [
  "Make a video about first-time buyer incentives",
  "Turn my listing footage into a tour",
  "Prep a CMA for my seller meeting Thursday",
  "Post for my open house this Saturday",
  "How do my credits work?",
];

const BROKER_SUGGESTIONS = [
  "Make a video about getting a mortgage when you're self-employed",
  "Post reminding clients to start their mortgage paperwork early",
  "Make a video on what the latest rate decision means",
  "Edit my footage into a short reel",
  "How do my credits work?",
];

export function AskBar({ dark = false, autoFocus = false, suggestions = true }: { dark?: boolean; autoFocus?: boolean; suggestions?: boolean }) {
  const router = useRouter();
  const broker = useDashboard().agent.audience === "broker";
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function send(prompt: string) {
    const p = prompt.trim();
    if (!p || pending) return;
    setError("");
    start(async () => {
      const r = await askAssistant(p);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setText("");
      router.push("/dashboard/assistant");
      router.refresh();
    });
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className={`flex items-center gap-2 rounded-2xl p-1.5 pl-4 ${dark ? "bg-white/10 ring-1 ring-white/15 focus-within:ring-white/40" : "bg-white ring-1 ring-ink/10 focus-within:ring-brand/50"}`}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus={autoFocus}
          maxLength={1500}
          placeholder={broker ? "Ask your assistant: a video, a post, a footage edit, or a question…" : "Ask your assistant: a video, a post, a footage edit, a CMA, or a question…"}
          className={`min-w-0 flex-1 bg-transparent py-2 text-sm outline-none ${dark ? "text-white placeholder:text-white/45" : "text-ink placeholder:text-ink/40"}`}
          aria-label="Ask your assistant"
        />
        <button type="submit" disabled={pending || !text.trim()} className="btn-primary !rounded-xl !px-3 !py-2" aria-label="Send">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} />}
        </button>
      </form>
      {error && <p className={`mt-2 text-xs ${dark ? "text-rose-300" : "text-rose-600"}`}>{error}</p>}
      {suggestions && (
        <div className="mt-3 flex flex-wrap gap-2">
          {(broker ? BROKER_SUGGESTIONS : SUGGESTIONS).map((s, i) => (
            <button
              key={s}
              type="button"
              disabled={pending}
              onClick={() => send(s)}
              className={`${i > 1 ? "hidden sm:inline-block" : ""} rounded-full px-3 py-1.5 text-xs font-medium transition ${dark ? "bg-white/5 text-white/70 ring-1 ring-white/10 hover:bg-white/10 hover:text-white" : "bg-ink/[0.03] text-ink/60 ring-1 ring-ink/10 hover:text-ink"}`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
