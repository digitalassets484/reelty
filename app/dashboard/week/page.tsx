"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/dashboard/Topbar";
import { useDashboard } from "@/components/DashboardProvider";
import { PlanItemCard } from "@/components/dashboard/PlanItemCard";
import { Countdown } from "@/components/dashboard/va";
import { sampleImage } from "@/lib/sample-images";
import { addExtra, approveAllScripts } from "@/app/assistant-actions";
import { creditsFor, extrasFor, type ContentTypeKey } from "@/lib/plans";
import { ASSISTANT_LABEL } from "@/lib/brand";
import { CheckCheck, Clock, Loader2, Plus, Zap } from "lucide-react";

export default function WeekPage() {
  const { agent, week, credits, plan } = useDashboard();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [borrow, setBorrow] = useState<{ type: ContentTypeKey; short: number } | null>(null);
  const locked = new Date(week.lockAt).getTime() <= Date.now();

  const weekly = week.items.filter((i) => i.slot !== "extra");
  const extras = week.items.filter((i) => i.slot === "extra");
  const scriptsToReview = week.items.filter((i) => i.status === "review" && i.contentType !== "marketing").length;

  function add(type: ContentTypeKey, withBorrow = false) {
    setMsg("");
    start(async () => {
      const r = await addExtra(type, { borrow: withBorrow });
      if (r.ok) {
        setBorrow(null);
        router.refresh();
      } else if ("needBorrow" in r && r.needBorrow) {
        setBorrow({ type, short: r.needBorrow });
      } else {
        setMsg(r.error);
      }
    });
  }

  return (
    <>
      <Topbar title="This week" subtitle="Review the scripts, pick your design, add extras. I build it all Sunday night." />
      <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
        <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <Clock size={20} />
          </span>
          <div className="flex-1">
            <div className="font-bold text-ink">
              Due {week.lockLabel} · <Countdown to={week.lockAt} /> left
            </div>
            <p className="text-sm text-ink/55">
              Anything you don&apos;t review by then, I approve as written and pick designs for you, so nothing is ever late.
            </p>
          </div>
          {scriptsToReview > 1 && (
            <button
              className="btn-primary !py-2.5 text-sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await approveAllScripts();
                  router.refresh();
                })
              }
            >
              <CheckCheck size={16} /> Approve all {scriptsToReview} scripts
            </button>
          )}
        </section>

        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Weekly + rollover" value={credits.allowance} />
          <Stat label="Planned" value={credits.committed} />
          <Stat label="Free for extras" value={Math.max(0, credits.available)} highlight />
        </div>

        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink/45">Your weekly content ({plan.key})</h2>
          {weekly.map((i) => (
            <PlanItemCard key={i.id} item={i} plan={agent.plan} locked={locked} />
          ))}
        </section>

        {extras.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-ink/45">Extras</h2>
            {extras.map((i) => (
              <PlanItemCard key={i.id} item={i} plan={agent.plan} locked={locked} />
            ))}
          </section>
        )}

        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-ink">Add an extra</h2>
            <span className="chip bg-brand/10 text-brand">
              <Zap size={13} /> {Math.max(0, credits.available)} free
            </span>
          </div>
          <p className="mt-1 text-sm text-ink/55">Paid from this week&apos;s spare credits. Want something specific? {ASSISTANT_LABEL} in your own words.</p>

          {borrow && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl bg-amber-50 p-4 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-amber-900">
                You&apos;re {borrow.short} credits short for this one. Borrow {borrow.short} from next week&apos;s credits?
              </p>
              <div className="flex gap-2">
                <button className="btn-primary !py-2 text-sm" disabled={pending} onClick={() => add(borrow.type, true)}>
                  Yes, borrow {borrow.short}
                </button>
                <button className="btn-ghost !py-2 text-sm" onClick={() => setBorrow(null)}>
                  No thanks
                </button>
              </div>
            </div>
          )}
          {msg && <p className="mt-3 text-sm text-rose-600">{msg}</p>}

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {extrasFor(agent.plan, agent.audience).map((t) => (
              <button
                key={t.key}
                type="button"
                disabled={pending || locked}
                onClick={() => add(t.key)}
                className="group flex items-start gap-3 rounded-xl p-4 text-left ring-1 ring-ink/10 transition hover:ring-brand/50 disabled:opacity-60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sampleImage(t.key, undefined, agent)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover object-top ring-1 ring-ink/10" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-ink">{t.label}</span>
                    <span className="text-xs font-semibold text-ink/45">
                      {creditsFor(t.key, agent.plan)}
                      {t.estimate ? "+" : ""} cr
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs text-ink/50">{t.blurb}</span>
                </span>
                {pending ? <Loader2 size={14} className="mt-1 animate-spin text-ink/30" /> : <Plus size={14} className="mt-1 text-ink/30" />}
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={`card p-4 ${highlight ? "ring-2 ring-brand/40" : ""}`}>
      <div className={`text-2xl font-extrabold ${highlight ? "text-brand" : "text-ink"}`}>{value}</div>
      <div className="text-xs text-ink/50">{label}</div>
    </div>
  );
}
