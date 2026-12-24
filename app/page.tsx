import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  Check,
  ShieldCheck,
  Sparkles,
  MessageSquareText,
  ListChecks,
  Users,
  FileText,
  Clapperboard,
  Newspaper,
  Megaphone,
  MapPin,
  Mic,
  RefreshCcw,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { HomeVideos, type HomeVideo } from "@/components/HomeVideos";
import { PLAN_DEFS, SETUP_FEE, type PlanKey } from "@/lib/plans";
import { BookCallLink } from "@/components/BookCallLink";
import { BRAND, ASSISTANT_LABEL } from "@/lib/brand";

// Comma-separated video URLs, in the order they rotate (hooks A, B, C).
const HOME_VIDEO_TITLES = ["Why aren't you posting?", "They just show up", "It runs itself"];
const HOME_VIDEO_POSTER = process.env.NEXT_PUBLIC_HOME_VIDEO_POSTER || "/videos/poster.jpg";
// Defaults to the three videos in public/videos; env vars can point at a CDN instead.
const HOME_VIDEO_DEFAULT = "/videos/reelty_home_A.mp4,/videos/reelty_home_B.mp4,/videos/reelty_home_C.mp4";
const HOME_VIDEOS: HomeVideo[] = (process.env.NEXT_PUBLIC_HOME_VIDEO_URLS || process.env.NEXT_PUBLIC_HOME_VIDEO_URL || HOME_VIDEO_DEFAULT)
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean)
  .map((src, n) => ({ src, title: HOME_VIDEO_TITLES[n] ?? `Video ${n + 1}`, poster: HOME_VIDEO_POSTER }));

export const metadata = {
  title: `${BRAND.name} · Done-for-you social content for realtors`,
  description:
    `Every week ${BRAND.name} writes, films and designs your social posts: local updates, listing tours, breaking news and branded designs. You approve, we post.`,
};

export default function Home() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-white">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-ink/5 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-ink/70 md:flex">
            <a href="#week" className="hover:text-ink">How it works</a>
            <a href="#samples" className="hover:text-ink">Samples</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-ink/70 hover:text-ink">
              Log in
            </Link>
            <Link href="/signup" className="btn-primary !px-4 !py-2.5 text-sm">
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="text-center lg:text-left">
            <span className="chip bg-brand/10 text-brand">
              <Sparkles size={14} /> Done-for-you content for realtors
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Your brand. Your market.
              <span className="block text-brand">Posted every week.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg text-ink/60 lg:mx-0">
              Every week {BRAND.name} writes, films and designs your posts: local updates, listing tours,
              breaking news and branded designs. All in your name, with your details. You approve,
              and it posts to your socials.
            </p>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/signup" className="btn-primary text-base">
                Get started <ArrowRight size={18} />
              </Link>
              <a href="#samples" className="btn-ghost text-base">
                See real samples
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-ink/55 lg:justify-start">
              {["5+ posts a week", "No filming every week", "Nothing posts without your OK"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check size={15} className="text-accent-dark" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm font-medium text-ink/45">
              Built for agents who are too busy closing to keep posting.
            </p>
            <BookCallLink
              className="mt-2 inline-block text-sm font-semibold text-brand hover:underline"
              label="Rather talk first? Book a quick call"
              icon={false}
            />
          </div>

          {/* phone fan */}
          <div className="relative mx-auto h-[330px] w-full max-w-[440px] sm:h-[480px]">
            <Phone
              src="/samples/marketing.jpg"
              alt="Marketing design sample"
              w={640}
              h={800}
              className="left-0 top-10 w-[46%] -rotate-6"
            />
            <Phone
              src="/samples/n-market.jpg"
              alt="Market update avatar video sample"
              w={480}
              h={854}
              className="left-1/2 top-0 z-10 w-[50%] -translate-x-1/2"
              video
            />
            <Phone
              src="/samples/breaking-news-post.jpg"
              alt="Breaking news post sample"
              w={640}
              h={800}
              className="right-0 top-10 w-[46%] rotate-6"
            />
          </div>
        </div>
      </section>

      {/* EXPLAINER VIDEOS (show once NEXT_PUBLIC_HOME_VIDEO_URLS is set) */}
      {HOME_VIDEOS.length > 0 && (
        <section className="pb-16">
          <div className="mx-auto max-w-4xl px-5 sm:px-6">
            <HomeVideos videos={HOME_VIDEOS} />
            <p className="mt-3 text-center text-sm text-ink/50">See how {BRAND.name} works in about a minute.</p>
          </div>
        </section>
      )}

      {/* TOO MANY HATS (the problem, before the solution) */}
      <section id="hats" className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-6">
          <div className="text-xs font-bold uppercase tracking-wide text-brand">Sound familiar?</div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">You already wear every&nbsp;hat.</h2>
          <ul className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2.5">
            {HATS.map((h, i) => (
              <li
                key={h}
                className={`rounded-full px-4 py-2 text-sm font-semibold ${
                  i === HATS.length - 1
                    ? "bg-brand text-white shadow-glow"
                    : "bg-white text-ink/70 ring-1 ring-ink/10"
                }`}
              >
                {h}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-8 max-w-2xl text-lg text-ink/60">
            Most weeks, content is the one that gets dropped. You&apos;re busy showing, negotiating and
            closing, and your feed goes quiet while other agents keep showing up.
          </p>
          <p className="mt-6 text-2xl font-extrabold tracking-tight text-ink">
            So hand us that one.{" "}
            <a href="#week" className="text-brand hover:underline">
              Here&apos;s how it works <ArrowRight size={20} className="inline -mt-1" />
            </a>
          </p>
        </div>
      </section>

      {/* YOUR WEEK */}
      <section id="week" className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="How it works"
            title={`Your week with ${BRAND.name}`}
            sub="Set up once. After that, a few minutes of approving is all it takes."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {[
              { day: "Thursday", icon: FileText, t: "Your plan is ready", d: "Scripts and design picks for next week, written for your city and niche." },
              { day: "Through Sunday", icon: ListChecks, t: "Pick and tweak", d: "Choose designs, edit any script or swap a piece. Or let us choose for you." },
              { day: "Sunday night", icon: Clapperboard, t: "We produce it", d: "Videos, tours and designs are made with your face, voice, logo and colours." },
              { day: "Monday", icon: CalendarClock, t: "Approve and post", d: "Review the finished posts. Approve, and they go out on schedule." },
            ].map((s, i) => (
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
            {[
              { icon: MapPin, t: "Local update video", d: "City news, new spots, market numbers from your local board." },
              { icon: Mic, t: "Avatar video", d: "You on camera, on a topic for your niche. Voice-over on Starter." },
              { icon: Clapperboard, t: "Property tour", d: "A walkthrough of your listing. Cinematic on Pro." },
              { icon: Newspaper, t: "Breaking news", d: "A trending local story and what it means for buyers and owners." },
              { icon: Megaphone, t: "Marketing design", d: "Pick 1 of 3 ready designs with your photo, details and logo." },
            ].map((s) => (
              <div key={s.t} className="card p-5">
                <s.icon size={20} className="text-brand" />
                <h3 className="mt-3 text-sm font-bold text-ink">{s.t}</h3>
                <p className="mt-1 text-sm text-ink/60">{s.d}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-ink/50">
            No listing this week? Swap the tour for another video at the same cost.
          </p>
        </div>
      </section>

      {/* SAMPLES */}
      <section id="samples" className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Real samples"
            title="This is what lands in your feed"
            sub={`Made with ${BRAND.name} for working realtors. Yours carry your face, name, brokerage and colours.`}
          />
          <div className={`mt-12 ${SAMPLE_ROW}`}>
            {VIDEO_SAMPLES.map((s) => (
              <Sample key={s.src} {...s} w={480} h={854} video />
            ))}
          </div>
          <div className={`mt-4 ${SAMPLE_ROW}`}>
            {PICTURE_SAMPLES.map((s) => (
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
            title="Real posts. Real numbers."
            sub="A few posts our team made for two working realtors. Counts are from Instagram, December 2026."
          />
          <div className="-mx-5 mt-12 flex snap-x scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
            {PROOF_POSTS.map((p) => (
              <a
                key={p.code}
                href={`https://www.instagram.com/${p.kind}/${p.code}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="group w-[44vw] max-w-[200px] shrink-0 snap-start lg:w-auto lg:max-w-none"
              >
                <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-ink shadow-sm ring-1 ring-ink/10 transition group-hover:-translate-y-1 group-hover:shadow-lg">
                  <Image
                    src={`/proof/${p.code}.jpg`}
                    alt={`${p.type} post by @${p.acct}`}
                    fill
                    sizes="(min-width: 1024px) 180px, 44vw"
                    className={p.kind === "p" ? "object-contain" : "object-cover object-top"}
                  />
                </div>
                <div className="mt-3 text-center">
                  <div className="text-2xl font-black tracking-tight text-ink">{p.stat}</div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-ink/60">{p.unit}</div>
                  <div className="mt-2 inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">{p.type}</div>
                  <div className="mt-1 text-xs text-ink/50">@{p.acct}</div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* YOUR VA */}
      <section id="features" className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Your dashboard"
            title="Like a marketing assistant that never takes a day off"
            sub="One screen. You never log into a video editor, a design tool or a scheduler."
          />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            <Feature icon={ListChecks} title="Today" text="What needs you right now, in one short list. Usually nothing." />
            <Feature icon={CalendarClock} title="This week" text="Your plan, credits and every piece, from script to posted." />
            <Feature icon={Sparkles} title={ASSISTANT_LABEL} text="Ask for a post, a script, a CMA outline or a listing presentation plan." />
            <Feature icon={Users} title="Leads" text="People who comment or message a keyword get an instant reply and land here." />
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="flex items-start gap-4 rounded-2xl bg-ink p-6 text-white grid-bg">
              <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={22} />
              <div>
                <div className="font-bold">Compliance built in</div>
                <p className="mt-1 text-sm text-white/70">
                  Nothing posts without your OK. Your brokerage and contact details are on every
                  piece, and market numbers come from your local board, not guesses.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 rounded-2xl bg-ink p-6 text-white grid-bg">
              <MessageSquareText className="mt-0.5 shrink-0 text-accent" size={22} />
              <div>
                <div className="font-bold">Turn comments into leads</div>
                <p className="mt-1 text-sm text-white/70">
                  Posts end with a keyword call to action. When someone comments or DMs it, they get
                  a reply right away (Growth and Pro), and an AI reply to follow-ups if you opt in (Pro).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          <SectionHead
            eyebrow="Pricing"
            title="Pick a plan. We handle the rest."
            sub={`Billed monthly, in CAD or USD at the same number, plus a one-time $${SETUP_FEE} setup fee on your first payment. Credits refill every week, and unused credits roll over.`}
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
                    <span className="chip absolute -top-3 left-7 bg-brand text-white">Most popular</span>
                  )}
                  <h3 className="text-lg font-bold text-ink">{def.key}</h3>
                  <p className="mt-1 text-sm text-ink/55">{p.blurb}</p>
                  <div className="mt-5 flex items-end gap-1">
                    <span className="text-4xl font-extrabold text-ink">${def.price}</span>
                    <span className="pb-1 text-sm text-ink/50">/month</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-brand">
                    {def.weeklyCredits} credits every week
                  </div>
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
          <div className="mt-6 flex justify-center">
            <BookCallLink className="btn-ghost text-sm" label="Questions first? Book a call" />
          </div>
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl bg-ink/[0.03] p-5 text-sm text-ink/60 ring-1 ring-ink/5">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <RefreshCcw size={16} className="text-brand" /> How credits work
            </div>
            <p className="mt-2">
              Designs, galleries, breaking news and short voice-overs are 5 credits. Market updates
              and simple avatar videos are 10. Polished avatar videos and standard tours are 15.
              Premium cinematic tours are 30. Need more for a big week? Borrow from next week, only
              after you approve it.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-ink/5 bg-ink/[0.015] py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-6">
          <SectionHead eyebrow="FAQ" title="The honest questions" />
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
      <section className="py-20">
        <div className="mx-auto max-w-5xl px-5 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl bg-ink p-10 text-center text-white grid-bg sm:p-12">
            <div className="pointer-events-none absolute -bottom-24 left-1/2 h-72 w-96 -translate-x-1/2 rounded-full bg-brand/30 blur-3xl" />
            <h2 className="relative text-3xl font-extrabold sm:text-4xl">Show up every week without lifting a finger.</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-white/70">
              Sign up today and your first weekly plan is ready on Thursday.
            </p>
            <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="btn-primary text-base">
                Get started <ArrowRight size={18} />
              </Link>
              <BookCallLink className="btn-ghost !bg-white/10 !text-white !ring-white/20 text-base hover:!bg-white/15" />
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-ink/5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-6">
          <Logo />
          <nav className="flex gap-6 text-sm text-ink/50">
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <Link href="/login" className="hover:text-ink">Log in</Link>
          </nav>
          <p className="text-xs text-ink/40">© {new Date().getFullYear()} {BRAND.name}</p>
        </div>
      </footer>
    </main>
  );
}

const PRICING: { key: PlanKey; blurb: string; featured?: boolean; features: string[] }[] = [
  {
    key: "Starter",
    blurb: "Post consistently with your voice, no camera.",
    features: [
      "5 posts every week, made for you",
      "Voice-over videos (no avatar)",
      "Weekly local update + breaking news",
      "Property tour from your photos",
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
      "Standard property tours",
      "Keyword auto-replies to comments and DMs",
      "Plenty of spare credits for extras",
    ],
  },
  {
    key: "Pro",
    blurb: "The full show, for agents who want to stand out.",
    features: [
      "Everything in Growth",
      "Premium cinematic listing tours",
      "2 marketing design picks a week",
      "AI replies to messages (opt-in)",
      "Priority 24h turnaround on extras",
      "Monthly performance report",
    ],
  },
];

// The jobs a working agent already does. The last one is the hat we take off.
const HATS = [
  "Listing agent",
  "Negotiator",
  "Showing agent",
  "Photographer",
  "Videographer",
  "Editor",
  "Copywriter",
  "Social media manager",
];

// Swipe row on phones and tablets, a 5-up grid on desktop.
const SAMPLE_ROW =
  "-mx-5 flex snap-x scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0";

const VIDEO_SAMPLES = [
  { src: "/samples/n-market.jpg", label: "Market update" },
  { src: "/samples/n-niche.jpg", label: "Niche video" },
  { src: "/samples/n-news.jpg", label: "Breaking news" },
  { src: "/samples/n-tour.jpg", label: "Listing tour" },
  { src: "/samples/n-voiceover.jpg", label: "Voice-over video" },
];

const PICTURE_SAMPLES = [
  { src: "/samples/just-listed.jpg", label: "Just listed" },
  { src: "/samples/just-sold.jpg", label: "Just sold" },
  { src: "/samples/open-house.jpg", label: "Open house" },
  { src: "/samples/marketing.jpg", label: "Marketing design" },
  { src: "/samples/tip-quote.jpg", label: "Buyer tip" },
];

// Real posts our team made (Peter's @newbuildguy and @celestina.realtor). Counts read on Instagram, Dec 16 2026.
// Never invent or round up these numbers; refresh them from Instagram when updating.
const PROOF_POSTS = [
  { code: "DeHbTKjzb3P", kind: "reel", stat: "444K", unit: "views", type: "Data reel", acct: "newbuildguy" },
  { code: "DgcnL1QRDHI", kind: "reel", stat: "163K", unit: "views", type: "Local data", acct: "newbuildguy" },
  { code: "DeZ2_o8TjRe", kind: "reel", stat: "22.7K", unit: "views", type: "Market update", acct: "newbuildguy" },
  { code: "DfcdU0rxKdR", kind: "reel", stat: "8,230", unit: "views", type: "Home tour", acct: "celestina.realtor" },
  { code: "DgaDOSqzAJs", kind: "p", stat: "2,172", unit: "likes · 332 comments", type: "Breaking news", acct: "newbuildguy" },
  { code: "DZcskJpT16L", kind: "reel", stat: "1,704", unit: "views", type: "Local news video", acct: "newbuildguy" },
];

const FAQ = [
  {
    q: "Do I need to film myself every week?",
    a: "No. On Growth and Pro we build a digital twin of you from one short clip at setup, and every video after that uses it. Starter uses your voice over photos and footage, with no avatar. If you do shoot your own clips, send them and we'll cut them into reels.",
  },
  {
    q: "What are credits?",
    a: "Each plan gets a set number of credits every week (50, 100 or 150). Your five weekly posts are paid for first, and whatever is left goes to extras you choose: another tour, a market update, a gallery and more. Unused credits roll over.",
  },
  {
    q: "Is there a setup fee?",
    a: `Yes, a one-time $${SETUP_FEE} on your first payment. It covers setting up your avatar, voice, brand kit and content plan. Switching plans later doesn't charge it again.`,
  },
  {
    q: "Will anything post without me seeing it?",
    a: "No. You review every finished post on Monday and nothing goes out until you approve it.",
  },
  {
    q: "Where do the market numbers come from?",
    a: "From your local real estate board and local news outlets. We never make up a stat.",
  },
  {
    q: "What if I don't have a listing this week?",
    a: "Swap the property tour for another video of the same cost, like a market update or an avatar video on a topic for your niche.",
  },
  {
    q: "Do I need Canva, a video editor or a scheduler?",
    a: `No. Everything happens in ${BRAND.name}: designs, videos and posting. You never see the tools behind it.`,
  },
];

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="text-xs font-bold uppercase tracking-widest text-brand">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 text-ink/55">{sub}</p>}
    </div>
  );
}

function Feature({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="card p-6">
      <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand">
        <Icon size={20} />
      </span>
      <h3 className="mt-4 font-bold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm text-ink/60">{text}</p>
    </div>
  );
}


function Phone({
  src,
  alt,
  w,
  h,
  className,
  video,
}: {
  src: string;
  alt: string;
  w: number;
  h: number;
  className: string;
  video?: boolean;
}) {
  return (
    <div className={`absolute overflow-hidden rounded-[1.6rem] bg-ink p-1.5 shadow-2xl ring-1 ring-ink/10 ${className}`}>
      <div className="relative overflow-hidden rounded-[1.25rem]">
        <Image src={src} alt={alt} width={w} height={h} className="h-auto w-full" priority />
        {video && <PlayBadge />}
      </div>
    </div>
  );
}

function Sample({ src, label, w, h, video }: { src: string; label: string; w: number; h: number; video?: boolean }) {
  return (
    <figure className="group w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-auto">
      <div className="relative overflow-hidden rounded-2xl bg-ink/5 ring-1 ring-ink/10">
        <Image
          src={src}
          alt={`${label} sample`}
          width={w}
          height={h}
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw"
          className="h-auto w-full transition duration-300 group-hover:scale-[1.03]"
        />
        {video && <PlayBadge />}
      </div>
      <figcaption className="mt-2 text-center text-xs font-semibold text-ink/60">{label}</figcaption>
    </figure>
  );
}

function PlayBadge() {
  return (
    <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M8 5v14l11-7z" />
      </svg>
    </span>
  );
}
