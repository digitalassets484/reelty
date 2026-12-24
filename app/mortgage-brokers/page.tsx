import { BRAND } from "@/lib/brand";
import Link from "next/link";
import {
  ArrowRight,
  BadgeDollarSign,
  Briefcase,
  CalendarClock,
  Check,
  Clapperboard,
  FileText,
  Handshake,
  KeyRound,
  Landmark,
  ListChecks,
  Megaphone,
  MessageSquareText,
  Mic,
  Newspaper,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { PROOF_POSTS, ProofPosts } from "@/components/marketing/ProofPosts";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { Phone, Sample, SAMPLE_ROW, SectionHead } from "@/components/marketing/ui";
import { BookCallLink } from "@/components/BookCallLink";
import { PLAN_DEFS, SETUP_FEE, type PlanKey } from "@/lib/plans";

export const metadata = {
  title: `${BRAND.name} for mortgage brokers · Done-for-you social content`,
  description:
    "Rate news, renewals, pre-approvals and first-time buyer tips, written, filmed and designed for you every week. In your name, with your licence details. You approve, we post.",
};

export default function MortgageBrokers() {
  return (
    <main className="min-h-screen overflow-x-clip bg-white">
      <SiteHeader active="mortgage-brokers" />

      {/* HERO */}
      <section className="relative">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="text-center lg:text-left">
            <span className="chip bg-brand/10 text-brand">
              <Sparkles size={14} /> For mortgage brokers · Early access
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Be their first call.
              <span className="block text-brand">Before the bank.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-ink/60 lg:mx-0">
              Rate news, renewals, pre-approvals, first-time buyers. Every week {BRAND.name} writes, films
              and designs your posts, in your name and with your licence details. You approve, and it
              posts to your socials.
            </p>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/signup" className="btn-primary text-base">
                Get early access <ArrowRight size={18} />
              </Link>
              <a href="#samples" className="btn-ghost text-base">
                See example posts
              </a>
            </div>
            <BookCallLink
              className="mt-4 inline-block text-sm font-semibold text-brand hover:underline"
              label="Rather talk first? Book a quick call"
              icon={false}
            />
            <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-ink/55 lg:justify-start">
              {["5+ posts a week", "No filming every week", "Nothing posts without your OK"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check size={15} className="text-accent-dark" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto h-[330px] w-full max-w-[440px] sm:h-[430px]">
            <Phone
              src="/samples/mb-before-closing.jpg"
              alt="Example post: don't do these before closing"
              w={640}
              h={800}
              className="left-0 top-16 w-[46%] -rotate-6"
            />
            <Phone
              src="/samples/mb-renewal.jpg"
              alt="Example post: your renewal letter is a first offer"
              w={640}
              h={800}
              className="left-1/2 top-4 z-10 w-[56%] -translate-x-1/2"
            />
            <Phone
              src="/samples/mb-rate-news.jpg"
              alt="Example post: what the Bank of Canada decision does to your payment"
              w={640}
              h={800}
              className="right-0 top-16 w-[46%] rotate-6"
            />
          </div>
        </div>
      </section>

      {/* THE HATS */}
      <section className="bg-ink py-20 text-white grid-bg">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            You already do six jobs before lunch.
          </h2>
          <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-3">
            {HATS.map((h) => (
              <li key={h} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white/85 sm:text-base">
                {h}
              </li>
            ))}
            <li className="rounded-full bg-brand px-4 py-2 text-sm font-semibold sm:text-base">Post something today</li>
          </ul>
          <p className="mx-auto mt-8 max-w-xl text-lg text-white/70">
            So the posting waits. Meanwhile, the bank is already in your client&apos;s inbox. Hand us
            that last job.
          </p>
        </div>
      </section>

      {/* BROKER TOPICS */}
      <section id="topics" className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Written for brokers"
            title="We talk mortgages, not listings"
            sub="Your scripts start from the questions borrowers ask, and the moments they need you."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TOPICS.map((t) => (
              <div key={t.title} className="card flex flex-col p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                  <t.icon size={20} />
                </span>
                <h3 className="mt-4 font-bold text-ink">{t.title}</h3>
                <p className="mt-1.5 text-sm text-ink/60">{t.text}</p>
                <p className="mt-4 border-l-2 border-brand pl-3 text-sm font-semibold text-ink">
                  &ldquo;{t.hook}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EVERY WEEK YOU GET */}
      <section className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Every week"
            title="Five posts, made for you, every week"
            sub="Your weekly credits pay for these first. Use what's left for extras, or roll it over."
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WEEKLY.map((s) => (
              <div key={s.t} className="card p-5">
                <s.icon size={20} className="text-brand" />
                <h3 className="mt-3 text-sm font-bold text-ink">{s.t}</h3>
                <p className="mt-1 text-sm text-ink/60">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SAMPLES */}
      <section id="samples" className="border-t border-ink/5 py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Example posts"
            title="Made for a broker's feed"
            sub="Example designs. Yours carry your name, brokerage, licence number, logo and colours."
          />
          <div className={`mt-12 ${SAMPLE_ROW}`}>
            {SAMPLES.map((s) => (
              <Sample key={s.src} {...s} w={640} h={800} />
            ))}
          </div>
        </div>
      </section>

      {/* REAL RESULTS */}
      <section id="results" className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Real results"
            title="These formats already get watched"
            sub="Local data, home prices and breaking news, made by our team for a working realtor. Yours use the same formats. Counts are from Instagram, December 2026."
          />
          <div className="mx-auto lg:max-w-4xl">
            <ProofPosts posts={BROKER_PROOF} />
          </div>
        </div>
      </section>

      {/* YOUR WEEK */}
      <section id="week" className="border-t border-ink/5 py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="How it works"
            title={`Your week with ${BRAND.name}`}
            sub="Set up once. After that, a few minutes of approving is all it takes."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {WEEK.map((s, i) => (
              <div key={s.t} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
                    <s.icon size={20} />
                  </span>
                  <span className="text-3xl font-black text-ink/10">{i + 1}</span>
                </div>
                <div className="mt-4 text-xs font-bold uppercase tracking-wide text-brand">{s.day}</div>
                <h3 className="mt-1 font-bold text-ink">{s.t}</h3>
                <p className="mt-1.5 text-sm text-ink/60">{s.d}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="flex items-start gap-4 rounded-2xl bg-ink p-6 text-white grid-bg">
              <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={22} />
              <div>
                <div className="font-bold">Your licence is on the line. We act like it.</div>
                <p className="mt-1 text-sm text-white/70">
                  Your registered name, brokerage and licence number go on your posts. No &ldquo;lowest
                  rate&rdquo; claims, no &ldquo;guaranteed approval&rdquo;, and nothing goes out until you
                  approve it.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-2xl bg-ink p-6 text-white grid-bg">
              <MessageSquareText className="mt-0.5 shrink-0 text-accent" size={22} />
              <div>
                <div className="font-bold">Turn comments into applications</div>
                <p className="mt-1 text-sm text-white/70">
                  &ldquo;Comment RENEW and I&apos;ll send you the checklist.&rdquo; They get a reply right
                  away (Growth and Pro), and an AI reply to follow-ups if you opt in (Pro). Every one
                  lands in your Leads list.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Pricing"
            title="Pick a plan. We handle the rest."
            sub="Billed monthly, in CAD or USD at the same number. Credits refill every week, and unused credits roll over."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PRICING.map((p) => {
              const def = PLAN_DEFS[p.key];
              return (
                <div
                  key={p.key}
                  className={`card relative flex flex-col p-7 ${p.featured ? "shadow-glow ring-2 ring-brand" : ""}`}
                >
                  {p.featured && (
                    <span className="chip absolute -top-3 left-7 bg-brand text-white">Best fit for most brokers</span>
                  )}
                  <h3 className="text-lg font-bold text-ink">{def.key}</h3>
                  <p className="mt-1 text-sm text-ink/55">{p.blurb}</p>
                  <div className="mt-5 flex items-end gap-1">
                    <span className="text-4xl font-extrabold text-ink">${def.price}</span>
                    <span className="pb-1 text-sm text-ink/50">/month</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-brand">{def.weeklyCredits} credits every week</div>
                  <div className="mt-1 text-xs text-ink/50">+ ${SETUP_FEE} one-time setup fee</div>
                  <Link
                    href={`/signup?plan=${def.key.toLowerCase()}`}
                    className={`mt-6 w-full ${p.featured ? "btn-primary" : "btn-dark"}`}
                  >
                    Choose {def.key}
                  </Link>
                  <ul className="mt-6 space-y-2.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-ink/70">
                        <Check size={16} className="mt-0.5 shrink-0 text-accent-dark" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-center text-sm text-ink/60">
            Plus a one-time <span className="font-semibold text-ink">${SETUP_FEE} setup fee</span> with your first payment. You won&apos;t pay
            it again if you switch plans or come back later.
          </p>
          <div className="mt-6 flex justify-center">
            <BookCallLink className="btn-ghost text-sm" label="Questions first? Book a call" />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-ink/5 py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-6">
          <SectionHead eyebrow="FAQ" title="What brokers ask us" />
          <div className="mt-10 space-y-4">
            {FAQ.map((f) => (
              <details key={f.q} className="card group p-6 open:shadow-glow">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                  {f.q}
                  <span className="text-xl leading-none text-brand transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm text-ink/60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-ink p-10 text-center text-white grid-bg sm:p-12">
            <div className="pointer-events-none absolute -bottom-24 left-1/2 h-72 w-96 -translate-x-1/2 rounded-full bg-brand/30 blur-3xl" />
            <h2 className="relative text-3xl font-extrabold sm:text-4xl">Stay in front of them until they need a mortgage.</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-white/70">
              You close the files. We keep your name in the feed.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="btn-primary text-base">
                Get early access <ArrowRight size={18} />
              </Link>
              <BookCallLink className="btn-ghost !bg-white/10 !text-white !ring-white/20 text-base hover:!bg-white/15" />
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

const HATS = [
  "Chase documents",
  "Shop lenders",
  "Call the realtor back",
  "Explain fixed vs. variable, again",
  "Watch renewal dates",
  "Save the deal on closing day",
];

const TOPICS = [
  {
    icon: TrendingUp,
    title: "Rate decisions",
    text: "What the central bank did, and what it means for a real monthly payment.",
    hook: "The rate decision just came out. Here's what it does to your payment.",
  },
  {
    icon: RefreshCcw,
    title: "Renewals",
    text: "Reach homeowners a few months early, before they sign what the bank mails them.",
    hook: "Your renewal letter is a first offer. Don't sign it yet.",
  },
  {
    icon: KeyRound,
    title: "First-time buyers",
    text: "Down payments, pre-approvals and closing costs, in plain words.",
    hook: "Pre-qualified and pre-approved are not the same thing.",
  },
  {
    icon: BadgeDollarSign,
    title: "Refinancing and equity",
    text: "When it makes sense, when it doesn't, and what it costs to find out.",
    hook: "Sitting on equity while paying card interest? Here's how to compare the two.",
  },
  {
    icon: Briefcase,
    title: "Self-employed borrowers",
    text: "Clients banks often turn away, and what a broker can do for them.",
    hook: "Your write-offs shrink your taxes. They can also shrink your mortgage.",
  },
  {
    icon: Handshake,
    title: "Realtor partners",
    text: "Posts agents want to share, so your name comes up when their buyers need financing.",
    hook: "Three things that make a buyer's financing look solid to a seller.",
  },
];

const WEEKLY = [
  { icon: Landmark, t: "Rate and market update", d: "Rate news and local market numbers, explained in under a minute." },
  { icon: Mic, t: "Avatar video", d: "You on camera, answering a real borrower question. Voice-over on Starter." },
  { icon: Clapperboard, t: "Client moment video", d: "A renewal, a first home, a refinance. One situation, explained start to finish." },
  { icon: Newspaper, t: "Breaking news", d: "A trending local story and what it means for anyone with a mortgage." },
  { icon: Megaphone, t: "Marketing design", d: "Pick 1 of 3 ready designs with your photo, details and logo." },
];

const WEEK = [
  { day: "Thursday", icon: FileText, t: "Your plan is ready", d: "Scripts and design picks for next week, written for your city and your kind of borrower." },
  { day: "Through Sunday", icon: ListChecks, t: "Pick and tweak", d: "Choose designs, edit any script or swap a piece. Or let us choose for you." },
  { day: "Sunday night", icon: Clapperboard, t: "We produce it", d: "Videos and designs are made with your voice, logo and colours. Your face too, on Growth and Pro." },
  { day: "Monday", icon: CalendarClock, t: "Approve and post", d: "Review the finished posts. Approve, and they go out on schedule." },
];

const SAMPLES = [
  { src: "/samples/mb-renewal.jpg", label: "Renewal" },
  { src: "/samples/mb-rate-news.jpg", label: "Rate news" },
  { src: "/samples/mb-before-closing.jpg", label: "Closing tips" },
  { src: "/samples/mb-preapproval.jpg", label: "Pre-approval" },
  { src: "/samples/mb-self-employed.jpg", label: "Self-employed" },
];

// Market and news formats only: listing tours don't apply to brokers.
const BROKER_PROOF = PROOF_POSTS.filter((p) =>
  ["Data reel", "Local data", "Market update", "Breaking news"].includes(p.type),
);

// Same plans and prices as realtors, minus the listing-tour perks.
const PRICING: { key: PlanKey; blurb: string; featured?: boolean; features: string[] }[] = [
  {
    key: "Starter",
    blurb: "Post consistently with your voice, no camera.",
    features: [
      "5 posts every week, made for you",
      "Voice-over videos (no avatar)",
      "Weekly rate and market update",
      "Breaking news",
      "1 marketing design pick a week",
      "Scheduled to all your socials",
    ],
  },
  {
    key: "Growth",
    blurb: "Your digital twin, on camera every week.",
    featured: true,
    features: [
      "Everything in Starter",
      "Your AI avatar, with polished edits",
      "Keyword auto-replies to comments and DMs",
      "Spare credits for extras, like a rate-day video",
    ],
  },
  {
    key: "Pro",
    blurb: "For brokers who want to be everywhere.",
    features: [
      "Everything in Growth",
      "The most credits for extra videos",
      "2 marketing design picks a week",
      "AI replies to messages (opt-in)",
      "Priority 24h turnaround on extras",
      "Monthly performance report",
    ],
  },
];

const FAQ = [
  {
    q: "Will you post rates for me?",
    a: "Only a rate you give us, with the terms that go with it. Advertising rules on rates are strict and rates change fast, so most posts explain what a change means instead of quoting a number.",
  },
  {
    q: "What about advertising rules?",
    a: "At setup you tell us what your regulator and brokerage require, like your registered name, brokerage name and licence or NMLS number, and we add it to your posts. You see every post before it goes out, so you or your brokerage can check it first.",
  },
  {
    q: "Do you write for Canada and the US?",
    a: "Yes, and the wording changes with the country. Canadian brokers get renewals, the stress test and Bank of Canada decisions. US brokers get rate locks, points, refinancing and the Fed.",
  },
  {
    q: "Where do the numbers come from?",
    a: "From the central bank, your local real estate board and local news outlets. We never make up a stat.",
  },
  {
    q: "Do I need to film myself every week?",
    a: "No. On Growth and Pro we build a digital twin of you from one short clip at setup, and every video after that uses it. Starter uses your voice over photos and footage, with no avatar.",
  },
  {
    q: "Is there a setup fee?",
    a: `Yes, $${SETUP_FEE} once, with your first payment. You won't pay it again if you switch plans or come back later.`,
  },
  {
    q: "What does early access mean?",
    a: `${BRAND.name} started with realtors, and mortgage brokers are next. You'd be one of our first brokers, so your feedback shapes what we make.`,
  },
];
