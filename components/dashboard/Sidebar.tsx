"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sun,
  ListChecks,
  MessageCircle,
  Users,
  Clapperboard,
  ImageIcon,
  LibraryBig,
  CalendarClock,
  Settings,
  LogOut,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useDashboard } from "@/components/DashboardProvider";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/app/actions";
import { ASSISTANT_LABEL } from "@/lib/brand";

type NavItem = { href: string; label: string; icon: LucideIcon; badge?: "needs" | "week" | "leads" };

// Assistant first: the agent's day starts with what the assistant did and needs.
const GROUPS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/dashboard", label: "Today", icon: Sun, badge: "needs" },
      { href: "/dashboard/week", label: "This week", icon: ListChecks, badge: "week" },
      { href: "/dashboard/assistant", label: ASSISTANT_LABEL, icon: MessageCircle },
      { href: "/dashboard/leads", label: "Leads", icon: Users, badge: "leads" },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/dashboard/library", label: "Library", icon: LibraryBig },
      { href: "/dashboard/schedule", label: "Calendar", icon: CalendarClock },
      { href: "/dashboard/create", label: "Make a video", icon: Clapperboard },
      { href: "/dashboard/picture-posts", label: "Picture posts", icon: ImageIcon },
    ],
  },
  { items: [{ href: "/dashboard/settings", label: "Settings", icon: Settings }] },
];

export function Sidebar({ isOwner = false }: { isOwner?: boolean }) {
  const path = usePathname();
  const { needsYou, week, leads } = useDashboard();
  const counts = {
    needs: needsYou.length,
    week: week.items.filter((i) => i.status === "review" || i.status === "needs_input").length,
    leads: leads.filter((l) => l.status !== "contacted" && l.status !== "closed").length,
  };
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/5 bg-ink px-4 py-5 text-white md:flex">
      <div className="px-2">
        <Logo dark />
      </div>
      <nav className="mt-8 flex flex-1 flex-col gap-5 overflow-y-auto">
        {GROUPS.map((g, gi) => (
          <div key={gi} className="flex flex-col gap-1">
            {g.title && <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-white/30">{g.title}</div>}
            {g.items.map((item) => {
              const active = path === item.href;
              const n = item.badge ? counts[item.badge] : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active ? "bg-brand text-white shadow-glow" : "text-white/60 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <item.icon size={18} />
                  <span className="flex-1">{item.label}</span>
                  {n > 0 && (
                    <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold ${active ? "bg-white text-brand" : "bg-accent text-ink"}`}>
                      {n}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      {isOwner && (
        <Link
          href="/admin"
          className="mb-2 flex items-center gap-3 rounded-xl bg-accent/15 px-3 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent/25"
        >
          <ShieldCheck size={18} /> Owner admin
        </Link>
      )}
      <Link
        href="/dashboard/assistant"
        className="btn-primary mt-2 w-full !py-2.5 text-sm"
      >
        <Sparkles size={15} /> Ask for something
      </Link>
      <form action={logoutAction} className="mt-2">
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/50 transition hover:bg-white/5 hover:text-white"
        >
          <LogOut size={18} /> Log out
        </button>
      </form>
    </aside>
  );
}

// Phones: the assistant tabs at the bottom of the screen (the sidebar is desktop-only).
const MOBILE: NavItem[] = [
  { href: "/dashboard", label: "Today", icon: Sun, badge: "needs" },
  { href: "/dashboard/week", label: "Week", icon: ListChecks, badge: "week" },
  { href: "/dashboard/assistant", label: "Ask", icon: MessageCircle },
  { href: "/dashboard/leads", label: "Leads", icon: Users, badge: "leads" },
  { href: "/dashboard/library", label: "Library", icon: LibraryBig },
];

export function MobileNav() {
  const path = usePathname();
  const { needsYou, week, leads } = useDashboard();
  const counts = {
    needs: needsYou.length,
    week: week.items.filter((i) => i.status === "review" || i.status === "needs_input").length,
    leads: leads.filter((l) => l.status !== "contacted" && l.status !== "closed").length,
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-ink pb-[env(safe-area-inset-bottom)] md:hidden">
      {MOBILE.map((item) => {
        const active = path === item.href;
        const n = item.badge ? counts[item.badge] : 0;
        return (
          <Link key={item.href} href={item.href} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${active ? "text-white" : "text-white/50"}`}>
            <item.icon size={20} className={active ? "text-brand-light" : ""} />
            {item.label}
            {n > 0 && <span className="absolute right-[22%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-ink">{n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
