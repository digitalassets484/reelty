"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Topbar } from "@/components/dashboard/Topbar";
import { AskBar } from "@/components/dashboard/AskBar";
import { useDashboard } from "@/components/DashboardProvider";
import { Ago, TypeIcon } from "@/components/dashboard/va";
import { acceptRequest } from "@/app/assistant-actions";
import type { RequestView } from "@/lib/data";
import { ASSISTANT_LABEL } from "@/lib/brand";
import { Check, Loader2, Plus, Sparkles } from "lucide-react";

const CAN_DO = [
  { type: "avatar", title: "Videos on anything", text: "Market news, tips, a new listing, a local story." },
  { type: "footage-edit", title: "Edit your footage", text: "Raw clips into a tour or a talking-head reel." },
  { type: "picture", title: "Picture posts", text: "Open house, just sold, holiday, quotes." },
  { type: "cma", title: "CMA prep", text: "Comparables plan and a listing presentation outline." },
];

const BROKER_CAN_DO = [
  { type: "avatar", title: "Videos on anything", text: "Renewals, pre-approvals, rate news, a borrower question." },
  { type: "footage-edit", title: "Edit your footage", text: "Raw clips into a talking-head reel." },
  { type: "picture", title: "Picture posts", text: "Tips, quotes, reminders, holidays." },
  { type: "client-moment", title: "Client moments", text: "One situation, start to finish: a renewal, a first home, a refinance." },
];

export default function AssistantPage() {
  const { requests, agent } = useDashboard();

  return (
    <>
      <Topbar title={ASSISTANT_LABEL} subtitle="Tell me what you need in your own words. I'll price it in credits and get it done." />
      <div className="mx-auto w-full max-w-3xl space-y-6 p-6">
        <div className="card p-5">
          <AskBar autoFocus />
        </div>

        {requests.length === 0 ? (
          <section className="grid gap-3 sm:grid-cols-2">
            {(agent.audience === "broker" ? BROKER_CAN_DO : CAN_DO).map((c) => (
              <div key={c.type} className="card flex gap-3 p-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <TypeIcon type={c.type} />
                </span>
                <div>
                  <h3 className="font-bold text-ink">{c.title}</h3>
                  <p className="text-sm text-ink/55">{c.text}</p>
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="space-y-5">
            {requests.map((r) => (
              <Exchange key={r.id} r={r} />
            ))}
          </section>
        )}
      </div>
    </>
  );
}

function Exchange({ r }: { r: RequestView }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [short, setShort] = useState(0);

  function accept(borrow = false) {
    setError("");
    start(async () => {
      const res = await acceptRequest(r.id, borrow);
      if (res.ok) {
        setShort(0);
        router.refresh();
      } else if ("needBorrow" in res && res.needBorrow) setShort(res.needBorrow);
      else setError(res.error);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm text-white">{r.prompt}</div>
      </div>
      <div className="flex gap-2">
        <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-accent">
          <Sparkles size={14} />
        </span>
        <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-sm text-ink/80 ring-1 ring-ink/[0.07]">
          <p className="whitespace-pre-line">{r.reply}</p>
          {r.status === "proposed" && r.contentType && (
            <div className="mt-3 space-y-2">
              {short > 0 ? (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3">
                  <span className="flex-1 text-xs text-amber-900">You&apos;re {short} credits short. Borrow {short} from next week?</span>
                  <button className="btn-primary !py-1.5 !text-xs" disabled={pending} onClick={() => accept(true)}>
                    Yes, borrow
                  </button>
                  <button className="btn-ghost !py-1.5 !text-xs" onClick={() => setShort(0)}>
                    Not now
                  </button>
                </div>
              ) : (
                <button className="btn-primary !py-2 text-sm" disabled={pending} onClick={() => accept()}>
                  {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Add to this week · {r.credits} credits
                </button>
              )}
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>
          )}
          {r.status === "added" && (
            <Link href="/dashboard/week" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline">
              <Check size={14} /> Added to this week. Review it there.
            </Link>
          )}
          <p className="mt-2 text-[11px] text-ink/35">
            <Ago iso={r.createdAt} />
          </p>
        </div>
      </div>
    </div>
  );
}
