"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { PlanItemView } from "@/lib/data";
import { swapsFor, type ContentTypeKey } from "@/lib/plans";
import {
  approvePlanItem,
  chooseDesign,
  provideInput,
  removeExtra,
  requestChanges,
  savePlanItem,
  swapPlanItem,
} from "@/app/assistant-actions";
import { StatusChip, TypeIcon, typeLabel } from "@/components/dashboard/va";
import { useDashboard } from "@/components/DashboardProvider";
import { designSample, sampleImage } from "@/lib/sample-images";
import { Check, ChevronDown, Info, Loader2, MessageSquareText, Pencil, Repeat, Send, Trash2 } from "lucide-react";

export function PlanItemCard({ item, plan, locked }: { item: PlanItemView; plan: string; locked: boolean }) {
  const router = useRouter();
  const { agent } = useDashboard();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [open, setOpen] = useState(item.status === "review" || item.status === "needs_input");
  const [mode, setMode] = useState<"view" | "edit" | "changes" | "swap">("view");
  const [hook, setHook] = useState(item.hook);
  const [script, setScript] = useState(item.script);
  const [caption, setCaption] = useState(item.caption);
  const [note, setNote] = useState("");
  const [input, setInput] = useState("");

  const editable = !locked && ["review", "changes", "approved", "needs_input"].includes(item.status);
  const isDesign = item.contentType === "marketing";
  const hasScript = Boolean(item.script || item.hook);
  const swaps = editable ? swapsFor(item.contentType as ContentTypeKey, plan, agent.audience) : [];

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError("");
    start(async () => {
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
      else {
        after?.();
        router.refresh();
      }
    });
  }

  return (
    <article className={`card overflow-hidden ${item.status === "review" || item.status === "needs_input" ? "ring-2 ring-amber-300/70" : ""}`}>
      <header className="flex items-center gap-3 p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={isDesign && item.choice !== null && item.options[item.choice] ? designSample(item.options[item.choice].label, agent) : sampleImage(item.contentType, undefined, agent)}
          alt=""
          className="h-12 w-12 shrink-0 rounded-xl object-cover object-top ring-1 ring-ink/10"
        />
        <button type="button" onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-ink/40">
            <span>{typeLabel(item.contentType, agent.audience)}</span>
            <span>·</span>
            <span>{item.slot === "extra" ? "Extra" : "Weekly"}</span>
            <span>·</span>
            <span>
              {item.credits} credits{item.borrowed ? ` (${item.borrowed} borrowed)` : ""}
            </span>
          </div>
          <h3 className="mt-0.5 font-bold text-ink sm:truncate">{item.title}</h3>
          <span className="mt-2 block sm:hidden">
            <StatusChip status={item.status} />
          </span>
        </button>
        <span className="hidden sm:block">
          <StatusChip status={item.status} />
        </span>
        <button type="button" onClick={() => setOpen(!open)} className="text-ink/40 hover:text-ink" aria-label={open ? "Collapse" : "Expand"}>
          <ChevronDown size={18} className={`transition ${open ? "rotate-180" : ""}`} />
        </button>
      </header>

      {open && (
        <div className="space-y-4 border-t border-ink/5 p-5">
          {/* Design pick */}
          {isDesign && (
            <div>
              <p className="mb-3 text-sm text-ink/60">
                Pick one. We fill it with your photo, details, logo and brand colours.
                {item.autoPicked && " I picked this one because the deadline passed."}
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {item.options.map((o, idx) => {
                  const chosen = item.choice === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!editable || pending}
                      onClick={() => run(() => chooseDesign(item.id, idx))}
                      className={`rounded-xl p-4 text-left ring-1 transition ${chosen ? "bg-brand/5 ring-2 ring-brand" : "ring-ink/10 hover:ring-brand/50"} disabled:cursor-default`}
                    >
                      <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-lg bg-ink/5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={designSample(o.label, agent)} alt={`${o.label} sample`} loading="lazy" className="h-full w-full object-cover object-top" />
                        <span className="chip absolute bottom-2 left-2 bg-black/60 !px-2 !py-0.5 text-[10px] text-white">Sample</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-ink">{o.label}</span>
                        {chosen && <Check size={16} className="text-brand" />}
                      </div>
                      <p className="mt-1 text-xs text-ink/50">{o.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Waiting on the agent */}
          {item.status === "needs_input" && (
            <div className="rounded-xl bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-800">I need {item.needs ?? "a few details"} for this one.</p>
              <p className="mt-0.5 text-xs text-rose-700/80">
                {item.contentType === "footage-edit"
                  ? "Paste a link to your clips (Drive, Dropbox, iCloud) and tell me what the video should say. If nothing comes in by the deadline, I'll drop it and your credits come back."
                  : "Paste the listing link and a link to your footage or photos (Drive, Dropbox, iCloud). No listing this week? Swap it below. If nothing comes in by the deadline, I'll make it a video you don't need a listing for."}
              </p>
              {editable && (
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(() => provideInput(item.id, input), () => setInput(""));
                  }}
                >
                  <input value={input} onChange={(e) => setInput(e.target.value)} className="input flex-1 !bg-white" placeholder={item.contentType === "footage-edit" ? "drive.google.com/…" : "realtor.ca/… and drive.google.com/…"} />
                  <button className="btn-primary !py-2.5 text-sm" disabled={pending || !input.trim()}>
                    <Send size={15} /> Send
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Script */}
          {hasScript && mode !== "edit" && (
            <div className="space-y-3">
              <Field label="Hook">
                <p className="text-sm font-semibold text-ink">“{item.hook}”</p>
              </Field>
              <Field label="Script">
                <p className="whitespace-pre-line text-sm text-ink/70">{item.script}</p>
              </Field>
              {item.caption && (
                <Field label="Caption">
                  <p className="whitespace-pre-line text-sm text-ink/60">{item.caption}</p>
                </Field>
              )}
            </div>
          )}
          {mode === "edit" && (
            <div className="space-y-3">
              <Field label="Hook">
                <input className="input" value={hook} onChange={(e) => setHook(e.target.value)} maxLength={500} />
              </Field>
              <Field label="Script">
                <textarea className="input min-h-[140px]" value={script} onChange={(e) => setScript(e.target.value)} maxLength={5000} />
              </Field>
              <Field label="Caption">
                <textarea className="input min-h-[80px]" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={2200} />
              </Field>
              <div className="flex gap-2">
                <button className="btn-primary !py-2.5 text-sm" disabled={pending} onClick={() => run(() => savePlanItem(item.id, { hook, script, caption }), () => setMode("view"))}>
                  {pending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save
                </button>
                <button className="btn-ghost !py-2.5 text-sm" onClick={() => setMode("view")}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {item.source && (
            <p className="flex gap-2 rounded-lg bg-ink/[0.03] p-3 text-xs text-ink/55">
              <Info size={14} className="mt-0.5 shrink-0" /> {item.source}
            </p>
          )}
          {item.note && item.status !== "needs_input" && (
            <p className="flex gap-2 rounded-lg bg-indigo-50 p-3 text-xs text-indigo-800">
              <MessageSquareText size={14} className="mt-0.5 shrink-0" />
              {item.status === "changes" ? `You asked: ${item.note}. The team updates it before production.` : `Your note: ${item.note}`}
            </p>
          )}

          {mode === "changes" && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => requestChanges(item.id, note), () => {
                  setNote("");
                  setMode("view");
                });
              }}
            >
              <textarea className="input min-h-[80px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder={agent.audience === "broker" ? "What should change? e.g. Mention self-employed clients, shorter intro." : "What should change? e.g. Mention the new LRT stop, shorter intro."} maxLength={1000} autoFocus />
              <div className="flex gap-2">
                <button className="btn-primary !py-2.5 text-sm" disabled={pending || !note.trim()}>
                  <Send size={15} /> Send to the team
                </button>
                <button type="button" className="btn-ghost !py-2.5 text-sm" onClick={() => setMode("view")}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {mode === "swap" && (
            <div className="rounded-xl bg-ink/[0.03] p-4">
              <p className="mb-3 text-sm text-ink/60">Swap for one of these (same or fewer credits):</p>
              <div className="flex flex-wrap gap-2">
                {swaps.map((t) => (
                  <button key={t.key} type="button" disabled={pending} onClick={() => run(() => swapPlanItem(item.id, t.key))} className="btn-ghost !py-2 text-sm">
                    <TypeIcon type={t.key} size={15} /> {t.label}
                  </button>
                ))}
                <button type="button" className="btn-ghost !py-2 text-sm" onClick={() => setMode("view")}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          {editable && mode === "view" && (
            <div className="flex flex-wrap gap-2 pt-1">
              {item.status !== "approved" && item.status !== "needs_input" && !isDesign && (
                <button className="btn-primary !py-2.5 text-sm" disabled={pending} onClick={() => run(() => approvePlanItem(item.id))}>
                  {pending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Approve
                </button>
              )}
              {hasScript && (
                <>
                  <button className="btn-ghost !py-2.5 text-sm" onClick={() => setMode("edit")}>
                    <Pencil size={15} /> Edit
                  </button>
                  <button className="btn-ghost !py-2.5 text-sm" onClick={() => setMode("changes")}>
                    <MessageSquareText size={15} /> Ask for changes
                  </button>
                </>
              )}
              {swaps.length > 0 && !isDesign && (
                <button className="btn-ghost !py-2.5 text-sm" onClick={() => setMode("swap")}>
                  <Repeat size={15} /> Swap
                </button>
              )}
              {item.slot === "extra" && (
                <button className="btn-ghost !py-2.5 text-sm text-rose-600" disabled={pending} onClick={() => run(() => removeExtra(item.id))}>
                  <Trash2 size={15} /> Remove
                </button>
              )}
            </div>
          )}
          {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>
      )}
    </article>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-ink/35">{label}</div>
      {children}
    </div>
  );
}
