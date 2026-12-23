import Link from "next/link";
import { Logo } from "@/components/Logo";

export type Audience = "realtors" | "mortgage-brokers";

const TABS: { key: Audience; label: string; href: string }[] = [
  { key: "realtors", label: "Realtors", href: "/" },
  { key: "mortgage-brokers", label: "Mortgage brokers", href: "/mortgage-brokers" },
];

// Every audience page has these section ids.
const SECTIONS = [
  { href: "#week", label: "How it works" },
  { href: "#samples", label: "Samples" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader({ active }: { active: Audience }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/5 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-6 md:py-4">
        <div className="flex items-center gap-6">
          <Logo />
          <AudienceTabs active={active} className="hidden md:flex" />
        </div>
        <nav aria-label="On this page" className="hidden items-center gap-6 text-sm font-medium text-ink/70 lg:flex">
          {SECTIONS.map((s) => (
            <a key={s.href} href={s.href} className="hover:text-ink">
              {s.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/login" className="whitespace-nowrap text-sm font-semibold text-ink/70 hover:text-ink">
            Log in
          </Link>
          <Link href="/signup" className="btn-primary whitespace-nowrap !px-4 !py-2.5 text-sm">
            Get started
          </Link>
        </div>
      </div>
      <div className="px-5 pb-2 sm:px-6 md:hidden">
        <AudienceTabs active={active} className="flex" />
      </div>
    </header>
  );
}

function AudienceTabs({ active, className }: { active: Audience; className: string }) {
  return (
    <nav aria-label="Who it's for" className={`gap-1 rounded-xl bg-ink/[0.05] p-1 text-sm font-semibold ${className}`}>
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-center transition ${
            t.key === active ? "bg-white text-ink shadow-sm" : "text-ink/60 hover:text-ink"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
