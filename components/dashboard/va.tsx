"use client";

// Small shared pieces for the assistant screens.
import { useEffect, useState } from "react";
import type { Audience } from "@/lib/audience";
import { contentType } from "@/lib/plans";
import {
  Clapperboard,
  Home,
  ImageIcon,
  KeyRound,
  LayoutGrid,
  Megaphone,
  Mic,
  Newspaper,
  Presentation,
  Scissors,
  Sparkles,
  TrendingUp,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export const TYPE_ICON: Record<string, LucideIcon> = {
  "local-update": Megaphone,
  avatar: UserRound,
  voiceover: Mic,
  "breaking-news": Newspaper,
  "market-update": TrendingUp,
  tour: Home,
  "premium-tour": Sparkles,
  "client-moment": KeyRound,
  marketing: LayoutGrid,
  gallery: ImageIcon,
  picture: ImageIcon,
  "footage-edit": Scissors,
  cma: Presentation,
};

export function TypeIcon({ type, size = 18 }: { type: string; size?: number }) {
  const I = TYPE_ICON[type] ?? Clapperboard;
  return <I size={size} />;
}

export function typeLabel(type: string, audience?: Audience) {
  return contentType(type, audience)?.label ?? type;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  review: { label: "Needs your review", cls: "bg-amber-100 text-amber-800" },
  needs_input: { label: "Waiting on you", cls: "bg-rose-100 text-rose-700" },
  changes: { label: "Revising", cls: "bg-indigo-100 text-indigo-700" },
  approved: { label: "Approved", cls: "bg-emerald-100 text-emerald-700" },
  in_production: { label: "In production", cls: "bg-brand/10 text-brand" },
  ready: { label: "Ready", cls: "bg-brand/10 text-brand" },
  posted: { label: "Posted", cls: "bg-ink/10 text-ink/60" },
};

export function StatusChip({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, cls: "bg-ink/10 text-ink/60" };
  return <span className={`chip whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

/** Live "2 days 5 hours" countdown. Renders nothing until mounted (no hydration mismatch). */
export function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return null;
  const ms = new Date(to).getTime() - now;
  if (ms <= 0) return <>now</>;
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return <>{d}d {h}h</>;
  if (h > 0) return <>{h}h {m}m</>;
  return <>{m}m</>;
}

export function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

/** relTime, rendered only after mount so server and client agree. */
export function Ago({ iso }: { iso: string }) {
  const [t, setT] = useState<string>("");
  useEffect(() => setT(relTime(iso)), [iso]);
  return <span suppressHydrationWarning>{t}</span>;
}
