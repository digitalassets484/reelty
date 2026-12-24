"use client";

import Link from "next/link";
import { Topbar } from "@/components/dashboard/Topbar";
import { AskBar } from "@/components/dashboard/AskBar";
import { useDashboard } from "@/components/DashboardProvider";
import { Ago, Countdown, StatusChip } from "@/components/dashboard/va";
import { sampleImage } from "@/lib/sample-images";
import { ArrowRight, CheckCircle2, Clapperboard, Flame, PartyPopper, Sparkles, Zap } from "lucide-react";
import type { Stage } from "@/lib/zone";

const STEPS: { key: Stage; title: string; when: string }[] = [
  { key: "review", title: "Review + pick", when: "Thu to Sun 9pm" },
  { key: "production", title: "We produce", when: "Sunday night" },
  { key: "approve", title: "Approve posts", when: "Monday" },
  { key: "posting", title: "Posting", when: "All week" },
];

export default function TodayPage() {
  const { agent, week, needsYou, credits, activity, content, plan, socials } = useDashboard();
  const noSocials = !socials.some((s) => s.connected);
  const first = agent.name.split(" ")[0];
  const reviewLeft = week.items.filter((i) => i.status === "review" || i.status === "needs_input").length;
  const posted = content.filter((c) => c.status === "posted");
  const stageIndex = STEPS.findIndex((s) => s.key === week.stage);

  const headline =
    needsYou.length === 0
      ? "You're all caught up. I've got this week handled."
      : week.stage === "review" && reviewLeft > 0
        ? `Next week is written. ${reviewLeft} piece${reviewLeft > 1 ? "s" : ""} to look at before Sunday 9pm.`
        : `${needsYou.length} thing${needsYou.length > 1 ? "s" : ""} need you. Everything else is handled.`;

  return (
    <>
      <Topbar title={`Hi ${first}`} subtitle="Your assistant's daily briefing." />
      <div className="space-y-6 p-6">
        {/* First thing after the dashboard opens: connect socials. */}
        {noSocials && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand p-6 text-white shadow-glow">
            <div>
              <h2 className="text-lg font-extrabold">Connect your socials and you&apos;re good to go</h2>
              <p className="mt-1 text-sm text-white/80">
                {socials.length > 0
                  ? `We have ${socials.map((s) => s.handle).filter(Boolean).slice(0, 3).join(", ")}. Connect them so approved posts go out on schedule.`
                  : "Connect Instagram, Facebook, TikTok and the rest so approved posts go out on schedule."}
              </p>
            </div>
            <Link href="/dashboard/settings#socials" className="btn-dark !py-2.5 text-sm">
              Connect socials <ArrowRight size={15} />
            </Link>
          </section>
        )}

        {/* Briefing */}
        <section className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white grid-bg">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
              <Sparkles size={14} /> Your assistant
            </div>
            <h2 className="mt-2 max-w-2xl text-xl font-extrabold leading-snug sm:text-2xl">{headline}</h2>
            <p className="mt-1 text-sm text-white/60">
              Production locks {week.lockLabel} ({agent.timezone.split("/")[1]?.replace("_", " ")} time) · <Countdown to={week.lockAt} /> left
            </p>

            <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STEPS.map((s, i) => {
                const active = i === stageIndex;
                const done = i < stageIndex;
                return (
                  <li
                    key={s.key}
                    className={`rounded-xl px-3 py-2.5 ring-1 ${active ? "bg-brand ring-brand shadow-glow" : done ? "bg-white/5 ring-white/10 text-white/50" : "bg-white/[0.03] ring-white/10 text-white/70"}`}
                  >
                    <div className="flex items-center gap-1.5 text-sm font-bold">
                      {done && <CheckCircle2 size={14} />} {s.title}
                    </div>
                    <div className={`text-xs ${active ? "text-white/80" : "text-white/45"}`}>{s.when}</div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6">
              <AskBar dark />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Needs you */}
          <div className="card min-w-0 p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-ink">Needs you</h2>
              <span className="chip bg-ink/[0.04] text-ink/55">{needsYou.length}</span>
            </div>
            {needsYou.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                <PartyPopper size={18} /> Nothing needs you right now. I&apos;ll let you know when something does.
              </div>
            ) : (
              <ul className="divide-y divide-ink/5">
                {needsYou.map((n) => (
                  <li key={n.id}>
                    <Link href={n.href} className="group flex items-center gap-4 py-3">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${n.urgent ? "bg-rose-500" : "bg-amber-400"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-ink">{n.title}</div>
                        <div className="text-xs text-ink/50">{n.detail}</div>
                      </div>
                      <ArrowRight size={16} className="text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Credits */}
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-ink">Credits</h2>
              <span className="chip bg-brand/10 text-brand">
                <Zap size={13} /> {plan.key}
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <span className="text-3xl font-extrabold text-ink">{Math.max(0, credits.available)}</span>
              <span className="text-sm text-ink/45">free of {credits.allowance}</span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${Math.min(100, Math.round((credits.committed / Math.max(1, credits.allowance)) * 100))}%` }}
              />
            </div>
            <dl className="mt-4 space-y-1.5 text-xs text-ink/55">
              <Row k="Weekly credits" v={credits.weekly} />
              {credits.rollover > 0 && <Row k="Rolled over" v={`+${credits.rollover}`} />}
              {credits.borrowedIn > 0 && <Row k="Borrowed last week" v={`−${credits.borrowedIn}`} />}
              <Row k="Planned so far" v={credits.committed} />
              {credits.borrowedOut > 0 && <Row k="Borrowed from the week after" v={credits.borrowedOut} />}
            </dl>
            <p className="mt-3 text-xs text-ink/45">Unused credits roll over. New credits arrive Sunday 9pm.</p>
            <Link href="/dashboard/week" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              Use them on extras <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Next week's plan preview */}
          <div className="card min-w-0 p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-ink">Next week&apos;s plan</h2>
              <Link href="/dashboard/week" className="text-sm font-semibold text-brand hover:underline">
                Open
              </Link>
            </div>
            <ul className="space-y-2">
              {week.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-ink/[0.02]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sampleImage(i.contentType, undefined, agent)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover object-top ring-1 ring-ink/10" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-ink">{i.title}</div>
                    <div className="text-xs text-ink/45">
                      {i.slot === "extra" ? "Extra" : "Weekly"} · {i.credits} credits
                    </div>
                  </div>
                  <StatusChip status={i.status} />
                </li>
              ))}
            </ul>
          </div>

          {/* Done for you */}
          <div className="card p-6">
            <h2 className="font-bold text-ink">Done for you</h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-sm text-ink/45">What I do for you shows up here.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {activity.slice(0, 7).map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent-dark" />
                    <div className="min-w-0">
                      <p className="text-sm text-ink/75">{a.text}</p>
                      <p className="text-[11px] text-ink/35">
                        <Ago iso={a.createdAt} />
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* What's working */}
        <section className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <Flame size={20} />
          </span>
          <div className="flex-1">
            <h2 className="font-bold text-ink">What&apos;s working</h2>
            <p className="text-sm text-ink/55">
              {posted.length >= 8
                ? "I'm comparing your posts by style and will shift your extras toward what gets the most views and comments."
                : `Once ${8 - posted.length} more post${8 - posted.length === 1 ? "" : "s"} go live, I'll show which styles get you the most views and comments, and lean your extras toward them.`}
              {plan.key === "Pro" && " Pro: you also get a monthly performance report."}
            </p>
          </div>
          <Link href="/dashboard/create" className="btn-ghost !py-2.5 text-sm">
            <Clapperboard size={15} /> Make something now
          </Link>
        </section>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="flex justify-between">
      <dt>{k}</dt>
      <dd className="font-semibold text-ink/75">{v}</dd>
    </div>
  );
}
