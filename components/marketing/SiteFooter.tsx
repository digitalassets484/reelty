import { BRAND } from "@/lib/brand";
import Link from "next/link";
import { Logo } from "@/components/Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-ink/5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-6">
        <Logo />
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink/50">
          <Link href="/" className="hover:text-ink">Realtors</Link>
          <Link href="/mortgage-brokers" className="hover:text-ink">Mortgage brokers</Link>
          <a href="#pricing" className="hover:text-ink">Pricing</a>
          <a href="#faq" className="hover:text-ink">FAQ</a>
          <Link href="/login" className="hover:text-ink">Log in</Link>
        </nav>
        <p className="text-xs text-ink/40">© {new Date().getFullYear()} {BRAND.name}</p>
      </div>
    </footer>
  );
}
