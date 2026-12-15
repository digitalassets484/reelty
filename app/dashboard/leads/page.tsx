"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/dashboard/Topbar";
import { useDashboard } from "@/components/DashboardProvider";
import { Ago } from "@/components/dashboard/va";
import { setLeadStatus } from "@/app/assistant-actions";
import { platformLabel } from "@/lib/mock-data";
import { Bot, Check, Lock, MessagesSquare, Users } from "lucide-react";

const FILTERS = [
  { key: "open", label: "To follow up" },
  { key: "contacted", label: "Contacted" },
  { key: "all", label: "All" },
];

const STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: "New", cls: "bg-rose-100 text-rose-700" },
  auto_replied: { label: "Auto-replied", cls: "bg-amber-100 text-amber-800" },
  ai_replied: { label: "AI replied", cls: "bg-indigo-100 text-indigo-700" },
  contacted: { label: "Contacted", cls: "bg-emerald-100 text-emerald-700" },
  closed: { label: "Closed", cls: "bg-ink/10 text-ink/55" },
};

export default function LeadsPage() {
  const { leads, plan, agent } = useDashboard();
  const router = useRouter();
  const [filter, setFilter] = useState("open");
  const [pending, start] = useTransition();

  const shown = leads.filter((l) =>
    filter === "all" ? true : filter === "contacted" ? l.status === "contacted" || l.status === "closed" : l.status !== "contacted" && l.status !== "closed",
  );

  function mark(id: string, status: string) {
    start(async () => {
      await setLeadStatus(id, status);
      router.refresh();
    });
  }

  return (
    <>
      <Topbar title="Leads" subtitle="People who commented a keyword or messaged you. I reply first; you close." />
      <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
        <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            {plan.aiReplies ? <Bot size={20} /> : <MessagesSquare size={20} />}
          </span>
          <div className="flex-1 text-sm text-ink/60">
            {!plan.autoResponders ? (
              <>
                <span className="font-semibold text-ink">Keyword auto-replies come with Growth and Pro.</span> When someone comments a keyword like
                &quot;VALUE&quot;, I reply publicly, send them a DM, and drop the lead here.
              </>
            ) : plan.aiReplies ? (
              <>
                <span className="font-semibold text-ink">Keyword auto-replies are on.</span>{" "}
                {agent.aiRepliesOptIn ? "AI replies to your DMs and comments are on too." : "AI replies to DMs and comments are off. Turn them on in Settings."}
              </>
            ) : (
              <>
                <span className="font-semibold text-ink">Keyword auto-replies are on.</span> Your scripts end with a keyword call to action; when someone
                comments it, I reply and DM them. You take it from there.
              </>
            )}
          </div>
          {!plan.autoResponders ? (
            <Link href="/dashboard/settings" className="btn-ghost !py-2.5 text-sm">
              <Lock size={14} /> See plans
            </Link>
          ) : plan.aiReplies ? (
            <Link href="/dashboard/settings" className="btn-ghost !py-2.5 text-sm">
              Settings
            </Link>
          ) : null}
        </section>

        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`chip !px-4 !py-1.5 ${filter === f.key ? "bg-ink text-white" : "bg-ink/[0.04] text-ink/60 hover:text-ink"}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div className="card flex flex-col items-center gap-2 p-10 text-center">
            <Users size={28} className="text-ink/25" />
            <p className="font-semibold text-ink">No leads here yet.</p>
            <p className="max-w-sm text-sm text-ink/50">When someone comments your keyword or DMs you, they show up here with what they asked for.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((l) => {
              const st = STATUS[l.status] ?? STATUS.new;
              return (
                <li key={l.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink/[0.05] text-sm font-bold text-ink/60">
                    {l.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{l.name}</span>
                      {l.handle && <span className="text-sm text-ink/45">{l.handle}</span>}
                      <span className={`chip ${st.cls}`}>{st.label}</span>
                    </div>
                    <p className="mt-1 text-sm text-ink/70">&ldquo;{l.message}&rdquo;</p>
                    <p className="mt-1 text-xs text-ink/40">
                      {l.source === "dm" ? "DM" : "Comment"} on {platformLabel(l.platform)}
                      {l.keyword ? ` · keyword ${l.keyword}` : ""} · <Ago iso={l.createdAt} />
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {l.status !== "contacted" && l.status !== "closed" ? (
                      <button className="btn-primary !py-2 text-sm" disabled={pending} onClick={() => mark(l.id, "contacted")}>
                        <Check size={14} /> I reached out
                      </button>
                    ) : (
                      <button className="btn-ghost !py-2 text-sm" disabled={pending} onClick={() => mark(l.id, l.status === "closed" ? "contacted" : "closed")}>
                        {l.status === "closed" ? "Reopen" : "Close"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
