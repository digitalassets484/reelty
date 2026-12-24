// Everything specific to mortgage brokers: weekly topics, design picks, the
// "make a video" formats, the rules every script must follow, and the checks
// that enforce them. Wording lives here so it can be changed in one place.
//
// These rules back the promises on /mortgage-brokers: no "lowest rate" or
// "guaranteed approval" claims, a rate only when the broker supplied it with
// its terms, no made-up numbers, and the broker's licence details on every post.
import type { VideoType } from "./mock-data";
import type { ContentTemplate } from "./content-templates";
import type { ScriptRequest, ScriptResult } from "./integrations/types";

export type Country = "CA" | "US";

export function countryOf(c: string | null | undefined): Country {
  return c === "US" ? "US" : "CA";
}

// ── Weekly topics ──────────────────────────────────────────────────────────

export type BrokerTopic = {
  title: string;
  /** Spoken opening line. */
  topic: string;
  /** The point of the video: the brief for Claude, read as-is by the mock writer. */
  angle: string;
  /** Comment keyword, used when the broker hasn't chosen their own. */
  keyword: string;
  /** Omitted = both countries. */
  country?: Country;
  /** Focus answers (lib/onboarding.ts) this topic fits best. */
  focus?: string[];
};

/** "Rate and market update" slot. {city} is filled in. */
export const BROKER_MARKET_TOPICS: BrokerTopic[] = [
  { country: "CA", title: "What a Bank of Canada decision changes for you", topic: "When the Bank of Canada makes a rate decision, here's who feels it first", angle: "Variable-rate mortgages and lines of credit follow it. A fixed rate you already have doesn't move until you renew. So before you react to the headline, check which one you have.", keyword: "RATE" },
  { country: "CA", title: "Why fixed rates move on their own", topic: "Fixed mortgage rates can move even when the Bank of Canada doesn't", angle: "Fixed rates follow the bond market. Variable rates follow the Bank of Canada. If you're choosing between them, you're really choosing which one you'd rather live with.", keyword: "RATE" },
  { country: "US", title: "What a Fed decision does to mortgage rates", topic: "The Fed doesn't set your mortgage rate", angle: "Mortgage rates follow the bond market, and they often move before the Fed says a word. So don't wait for the announcement to start your paperwork.", keyword: "RATE" },
  { country: "US", title: "When to lock your rate", topic: "A rate lock holds your rate while your loan closes", angle: "It lasts a set number of days, so the date you lock matters as much as the rate. Ask what happens if closing runs late, before you lock.", keyword: "LOCK" },
  { title: "{city} home prices and your mortgage", topic: "The latest {city} housing numbers are worth a look before you shop", angle: "Prices decide how much you need to borrow. How fast homes sell decides how ready your financing has to be. Get the paperwork done first, then go looking.", keyword: "READY" },
  { title: "Buying in {city}: get financing ready first", topic: "If you're planning to buy in {city}, start with the mortgage, not the listings", angle: "You'll know your real budget, you'll know your payment, and a seller will take your offer more seriously.", keyword: "READY" },
];

/** Avatar / voice-over slot: one borrower question, answered. */
export const BROKER_QUESTION_TOPICS: BrokerTopic[] = [
  { country: "CA", focus: ["Renewals"], title: "Your renewal letter is a first offer", topic: "Your renewal letter is a first offer. Don't sign it yet", angle: "Your lender is hoping you'll sign and send it back. Start comparing a few months early, look at the terms as well as the rate, and then decide if staying is really the better deal.", keyword: "RENEW" },
  { country: "CA", focus: ["First-time buyers"], title: "The stress test, in plain words", topic: "The stress test decides your budget more than your bank balance does", angle: "Lenders check whether you could still pay at a higher rate than the one you're offered. That's why your approval can come in lower than you expected, and why paying off a car loan first can help.", keyword: "BUDGET" },
  { country: "US", focus: ["Refinancing and equity"], title: "When a refinance is worth it", topic: "A lower rate doesn't always mean you should refinance", angle: "You pay closing costs up front, so work out how many months it takes to earn them back. If you'll move before then, it may not be worth it.", keyword: "REFI" },
  { country: "US", focus: ["First-time buyers"], title: "Should you pay points?", topic: "Points are money you pay up front for a lower rate", angle: "They only pay off if you keep the loan long enough. If you might move or refinance soon, keep the cash.", keyword: "POINTS" },
  { focus: ["First-time buyers"], title: "Pre-qualified isn't pre-approved", topic: "Pre-qualified and pre-approved are not the same thing", angle: "One is a quick estimate from what you tell us. The other means a lender has looked at your income and credit. Know which one you have before you make an offer.", keyword: "READY" },
  { focus: ["Self-employed borrowers"], title: "Self-employed? Read this before tax time", topic: "Your write-offs shrink your taxes. They can also shrink your mortgage", angle: "Lenders look at the income you report. If you plan to buy in the next couple of years, talk to your accountant and your broker before you file.", keyword: "SELF" },
  { focus: ["Refinancing and equity", "Debt consolidation"], title: "Home equity or credit cards?", topic: "Sitting on equity while paying card interest? Here's how to compare the two", angle: "Add up the full cost both ways, including fees and how long you'd take to pay it off. Moving debt onto your home can lower the payment and still cost more over time.", keyword: "EQUITY" },
  { focus: ["Realtor partners", "First-time buyers"], title: "What makes a buyer's financing look solid", topic: "Three things make a buyer's financing look solid to a seller", angle: "A full pre-approval, a down payment you can show, and a broker who answers the phone. Realtors, send this to your buyers.", keyword: "READY" },
  { title: "Don't do these before closing", topic: "You're approved. Now don't touch anything until you close", angle: "No new car loan, no new credit card, no job change without calling first. Lenders can check again right before closing.", keyword: "CLOSING" },
];

/**
 * "Client moment" slot: one situation, start to finish. Always told as a common
 * situation, never as a real client, because we don't invent client stories.
 */
export const BROKER_MOMENT_TOPICS: BrokerTopic[] = [
  { country: "CA", focus: ["Renewals"], title: "The renewal letter on the kitchen table", topic: "Say your renewal letter just landed", angle: "You've been with the same bank since you bought, so you almost sign it. Instead, you send it to me. We compare it with other lenders, check what switching would cost, and look at the terms side by side. Then you choose. Sometimes that's staying put, and now you know why.", keyword: "RENEW" },
  { country: "US", focus: ["Refinancing and equity"], title: "Thinking about a refinance, start to finish", topic: "Say you bought a few years ago and you're wondering about a refinance", angle: "We look at what you owe, what closing would cost, and how long you plan to stay. Then we work out when it would pay for itself. If the answer is never, I'll tell you to keep the loan you have.", keyword: "REFI" },
  { focus: ["First-time buyers"], title: "Your first home, from first call to keys", topic: "Say you're buying your first home and have no idea where to start", angle: "First, a short call about income, savings and debts. Then documents. Then a pre-approval, so you shop with a real budget. You find the place, we finish the approval, and you get the keys.", keyword: "FIRST" },
  { focus: ["Self-employed borrowers"], title: "The bank said no to your business income", topic: "Say you run your own business and the bank just said no", angle: "That's one lender's answer. We go through your returns and your statements, and look for lenders who understand self-employed income. It might be yes, it might be not yet, and either way you leave with a plan.", keyword: "SELF" },
  { focus: ["Refinancing and equity", "Debt consolidation"], title: "Three debts, one decision", topic: "Say you have a mortgage, a car loan and two credit cards", angle: "We put every payment on one page. Then we compare keeping them with rolling some into the mortgage, including the fees and the longer payoff. You see both totals before you decide anything.", keyword: "EQUITY" },
];

const fill = (s: string, city: string) => s.replaceAll("{city}", city);

/** Topics for this broker: their country, their focus first, city filled in. */
export function brokerTopics(list: BrokerTopic[], who: { country: string; city: string; focus?: string[] }): BrokerTopic[] {
  const c = countryOf(who.country);
  const mine = list.filter((t) => !t.country || t.country === c);
  const matched = mine.filter((t) => t.focus?.some((f) => who.focus?.includes(f)));
  const others = mine.filter((t) => !matched.includes(t));
  // Every other topic is one they focus on; the rest keeps the feed from repeating.
  const use = matched.length && others.length ? others.flatMap((t, i) => [matched[i % matched.length], t]) : mine;
  return use.map((t) => ({ ...t, title: fill(t.title, who.city), topic: fill(t.topic, who.city), angle: fill(t.angle, who.city) }));
}

export function brokerDesignOptions(country: string): { label: string; note: string }[] {
  const us = countryOf(country) === "US";
  return [
    us
      ? { label: "Pre-approval checklist", note: "What to gather before you shop, with your details on the last slide" }
      : { label: "Renewal checklist", note: "What to check before you sign, with your details on the last slide" },
    us
      ? { label: "Rate lock explained", note: "One simple graphic in your brand colours" }
      : { label: "Rate decision explained", note: "One simple graphic in your brand colours" },
    { label: "Mortgage myth vs. fact", note: "Bold quote card with your contact details" },
  ];
}

// ── "Make a video" formats ─────────────────────────────────────────────────

export const BROKER_VIDEO_TYPES: VideoType[] = [
  {
    id: "talking-head",
    label: "Borrower Question",
    emoji: "🗣️",
    blurb: "Answer one question borrowers keep asking you.",
    card: { title: "Borrower Question", tagline: "One question, answered", gradient: "from-teal-600 to-emerald-700" },
    inputs: [
      { key: "topic", label: "The question", placeholder: "Should I sign my renewal letter?" },
      { key: "angle", label: "Your answer", placeholder: "Not yet. Compare it first, a few months early…", type: "textarea" },
    ],
  },
  {
    id: "client-moment",
    label: "Client Moment",
    emoji: "🔑",
    blurb: "A renewal, a first home, a refinance: one situation, start to finish.",
    card: { title: "Client Moment", tagline: "One situation, start to finish", gradient: "from-emerald-500 to-teal-600" },
    inputs: [
      { key: "topic", label: "The situation", placeholder: "Say you run your own business and the bank just said no" },
      { key: "angle", label: "What happens, step by step", placeholder: "We go through your returns, find lenders who understand your income…", type: "textarea" },
    ],
  },
  {
    id: "breaking-news",
    label: "Breaking News",
    emoji: "🚨",
    blurb: "A rate decision or local story, and what it means for a mortgage.",
    card: { title: "Breaking News", tagline: "Your take on the headline", gradient: "from-red-600 to-rose-700" },
    inputs: [
      { key: "topic", label: "What's happening", placeholder: "The central bank just made its rate decision" },
      { key: "area", label: "City / area", placeholder: "Calgary" },
      { key: "facts", label: "The facts", placeholder: "What was announced, and where you read it", type: "textarea" },
      { key: "take", label: "Your take", placeholder: "If you're on a variable rate, call me before you change anything.", type: "textarea" },
    ],
  },
  {
    id: "market-update",
    label: "Rate and Market Update",
    emoji: "📈",
    blurb: "What changed, and what it does to a payment.",
    card: { title: "Rate and Market Update", tagline: "Be the one who explains it", gradient: "from-blue-600 to-cyan-600" },
    inputs: [
      { key: "area", label: "Area", placeholder: "Calgary" },
      { key: "stat", label: "What changed", placeholder: "Paste the number and its source, or leave it out" },
      { key: "take", label: "Your take", placeholder: "What it means for someone renewing or buying", type: "textarea" },
    ],
  },
  {
    id: "data-reel",
    label: "Data Reel",
    emoji: "📊",
    blurb: "Local numbers on screen, with your one-line read.",
    card: { title: "Data Reel", tagline: "When the news is a number", gradient: "from-blue-700 to-indigo-900" },
    inputs: [
      { key: "area", label: "City / area", placeholder: "Calgary" },
      { key: "headline", label: "Headline", placeholder: "Home sales by price range this month" },
      { key: "numbers", label: "The numbers (one per line)", placeholder: "From your local board or the central bank", type: "textarea" },
      { key: "take", label: "Your one-line read", placeholder: "More choice means more time to get your financing right." },
    ],
  },
  {
    id: "meet-the-agent",
    label: "Meet Your Broker",
    emoji: "👋",
    blurb: "Who you are and who you help.",
    card: { title: "Meet Your Broker", tagline: "Introduce yourself", gradient: "from-rose-500 to-pink-600" },
    inputs: [
      { key: "years", label: "Years in the business", placeholder: "8 years" },
      { key: "specialty", label: "Who you help most", placeholder: "Self-employed and first-time buyers" },
      { key: "note", label: "What makes you different", placeholder: "I explain every option, including staying with your bank", type: "textarea" },
    ],
  },
];

const PRESENTER = "Digital twin talking head.";

export const BROKER_TEMPLATES: Record<string, ContentTemplate> = {
  "talking-head": {
    lengthSec: [20, 45],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "The borrower's question or the belief that costs them. “Your renewal letter is a first offer.”" },
      { label: "The answer", secs: "3–30", pattern: "One idea in plain words. No jargon without explaining it." },
      { label: "CTA", secs: "30–45", pattern: "“Comment [KEYWORD] or send me a message and I'll walk you through it.”" },
    ],
    onScreen: "Short headline of the question.",
    hashtags: ["#mortgagebroker", "#mortgagetips"],
    presenter: PRESENTER,
  },
  "client-moment": {
    lengthSec: [30, 55],
    beats: [
      { label: "The moment", secs: "0–5", pattern: "Put the viewer in it. “Say your renewal letter just landed.”" },
      { label: "What we do", secs: "5–35", pattern: "Two or three steps, in order." },
      { label: "How it ends", secs: "35–45", pattern: "They choose with the facts in front of them. No promised result." },
      { label: "CTA", secs: "45–55", pattern: "“In that spot now? Comment [KEYWORD] or send me a message.”" },
    ],
    onScreen: "The situation in a few words.",
    hashtags: ["#mortgagebroker", "#homeowners"],
    presenter: PRESENTER,
    notes: "Tell it as a common situation, not as a real client, unless the broker supplied the story.",
  },
  "breaking-news": {
    lengthSec: [20, 45],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "The headline, and who it touches." },
      { label: "What happened", secs: "3–12", pattern: "Plain facts, 1–2 sentences." },
      { label: "What it means", secs: "12–35", pattern: "For someone renewing, buying or refinancing." },
      { label: "CTA", secs: "35–45", pattern: "“Not sure what it means for yours? Send me a message.”" },
    ],
    onScreen: "Bold headline of the core fact.",
    hashtags: ["#mortgagebroker", "#mortgagenews"],
    presenter: PRESENTER,
    notes: "Stay out of partisan politics.",
  },
  "market-update": {
    lengthSec: [30, 55],
    beats: [
      { label: "What changed", secs: "0–8", pattern: "The decision or the number, and its source." },
      { label: "Who feels it", secs: "8–35", pattern: "Fixed or variable, renewing or buying." },
      { label: "What to do", secs: "35–45", pattern: "One sensible next step." },
      { label: "CTA", secs: "45–55", pattern: "Comment the keyword or send a message." },
    ],
    onScreen: "What changed, in a few words.",
    hashtags: ["#mortgagebroker", "#mortgagerates"],
    presenter: PRESENTER,
  },
  "data-reel": {
    lengthSec: [20, 45],
    beats: [
      { label: "Cold open", secs: "0–4", pattern: "Why this number matters to a borrower." },
      { label: "The data", secs: "4–30", pattern: "Only the supplied numbers, one at a time." },
      { label: "Your read", secs: "30–45", pattern: "One line, then the CTA." },
    ],
    onScreen: "Animated numbers over city footage.",
    hashtags: ["#mortgagebroker", "#housingmarket"],
    presenter: "Digital twin open and sign-off; data in between.",
  },
};

// ── Rules for the script writer ────────────────────────────────────────────

export function brokerRules(country: Country): string {
  const words =
    country === "US"
      ? "Use US terms: rate locks, points, refinancing, the Fed, closing costs, loan officer or broker. Don't mention the Bank of Canada, the stress test or Canadian renewals."
      : "Use Canadian terms and spelling: renewals, the stress test, the Bank of Canada, fixed and variable. Don't mention the Fed, points, rate locks or US loan programs.";
  return `Rules you must never break (mortgage advertising is regulated):
- Never claim the lowest, best or cheapest rate, not even to argue against it.
- Never promise, guarantee or imply approval, savings or a result.
- Only use a number (rate, percentage, dollar amount, basis points) if it is in the details you were given. Never make one up, not even as an example.
- Only state a rate if the details give it with its terms (${country === "US" ? "the APR" : "the term, and whether it's fixed or variable"}). Say the terms next to it. If the terms are missing, leave the rate out.
- Never invent a client, a story, a testimonial or a news event.
- Don't tell anyone what they qualify for. Say what lenders look at.
- Don't write the broker's licence line. It's added automatically.
${words}`;
}

const NUMBER_WORDS =
  "(?:zero|half|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)";
const FIGURES = new RegExp(
  `\\$\\s?\\d[\\d,.]*\\s?(?:k|m|million|thousand)?\\b|\\d[\\d,.]*\\s?(?:%|per ?cent\\b|basis points?\\b|bps\\b)|\\b${NUMBER_WORDS}(?:[ -](?:point|and|a|${NUMBER_WORDS}))*\\s(?:per ?cent|basis points?)\\b`,
  "gi",
);
const PERCENT = /(?:%|per ?cent\b)/i;
const RATE_WORDS = /\brates?\b|\bfixed\b|\bvariable\b|\badjustable\b|\bAPR\b|\bARM\b|\block(?:ed)?\b/i;

const BANNED: [RegExp, string][] = [
  [/\b(?:lowest|best|cheapest|unbeatable|rock[- ]bottom)\b[^.!?\n]{0,30}\brates?\b/i, "a lowest or best rate claim"],
  [/\brates?\b[^.!?\n]{0,25}\b(?:lowest|cheapest|unbeatable|can(?:'|’)?t be beat)/i, "a lowest or best rate claim"],
  [/\bbeat any\b[^.!?\n]{0,20}\brates?\b/i, "a lowest or best rate claim"],
  [/\bguarantee[ds]?\b/i, "a guarantee"],
  [/\b(?:instant|automatic|sure|certain) approvals?\b/i, "a promise of approval"],
  [/\b(?:everyone|everybody|anyone) (?:gets|is|can get) approved\b/i, "a promise of approval"],
  [/\b(?:you(?:'|’)ll|you will) (?:be|get) approved\b/i, "a promise of approval"],
  [/\bno credit checks?\b/i, "a no credit check claim"],
];

/** Claims a mortgage broker's post can't make. Returns what was found, in plain words. */
export function bannedClaims(text: string): string[] {
  return Array.from(new Set(BANNED.filter(([re]) => re.test(text)).map(([, why]) => why)));
}

const norm = (s: string) => s.toLowerCase().replace(/per ?cent/g, "%").replace(/[\s,]/g, "").replace(/\.$/, "");

function hasTerms(text: string, country: Country): boolean {
  return country === "US"
    ? /\bAPR\b/i.test(text)
    : /\b(?:\d+|one|two|three|four|five|seven|ten)[- ]?(?:years?|yr)\b/i.test(text) && /\b(?:fixed|variable)\b/i.test(text);
}

/** Problems in one sentence, given what the broker supplied. `whole` is the full text it sits in. */
function sentenceProblems(sentence: string, whole: string, supplied: Set<string>, country: Country): string[] {
  const out = bannedClaims(sentence);
  for (const fig of sentence.match(FIGURES) ?? []) {
    if (!supplied.has(norm(fig))) out.push(`a number you didn't give us (${fig.trim()})`);
    else if (PERCENT.test(fig) && RATE_WORDS.test(sentence) && !hasTerms(whole, country)) {
      out.push(country === "US" ? `a rate without its APR (${fig.trim()})` : `a rate without its term and type (${fig.trim()})`);
    }
  }
  return out;
}

const sentences = (t: string) => t.match(/[^.!?\n]+(?:\.(?=\d)[^.!?\n]*)*(?:[.!?]+["”']?|\n+|$)/g) ?? [];

function suppliedFigures(inputs: Record<string, string>): Set<string> {
  return new Set((Object.values(inputs).join("\n").match(FIGURES) ?? []).map(norm));
}

type Copy = Pick<ScriptResult, "hook" | "script" | "caption" | "onScreen">;
const COPY_KEYS = ["hook", "script", "caption", "onScreen"] as const;

/** Everything in a written script that breaks the rules above. Empty = good to go. */
export function brokerProblems(r: Copy, req: Pick<ScriptRequest, "inputs" | "country">): string[] {
  const supplied = suppliedFigures(req.inputs);
  const country = countryOf(req.country);
  const out: string[] = [];
  for (const k of COPY_KEYS) {
    const t = r[k] ?? "";
    for (const s of sentences(t)) out.push(...sentenceProblems(s, t, supplied, country));
  }
  return Array.from(new Set(out));
}

/** Last resort: drop the sentences that break the rules and keep the rest. */
export function scrubBrokerCopy(r: ScriptResult, req: Pick<ScriptRequest, "inputs" | "country">): ScriptResult {
  const supplied = suppliedFigures(req.inputs);
  const country = countryOf(req.country);
  const clean = (t: string) =>
    sentences(t)
      .filter((s) => sentenceProblems(s, t, supplied, country).length === 0)
      .join("")
      .trim();
  const next = "Thinking about your mortgage? Send me a message and we'll look at your options together.";
  return {
    ...r,
    hook: clean(r.hook) || "Thinking about your mortgage?",
    script: clean(r.script) || next,
    caption: clean(r.caption) || next,
    onScreen: r.onScreen === undefined ? undefined : clean(r.onScreen) || "YOUR MORTGAGE, EXPLAINED",
  };
}

// ── Licence line ───────────────────────────────────────────────────────────

type BrokerProfile = { name: string; brokerage: string; onboarding?: unknown };

function answer(a: BrokerProfile, key: string): string {
  const o = a.onboarding;
  const v = o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>)[key] : "";
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

export function brokerLicence(a: BrokerProfile) {
  return { licensedName: answer(a, "licensedName"), licence: answer(a, "licence"), disclaimer: answer(a, "disclaimer") };
}

/** Registered name, brokerage and licence numbers, plus any text their regulator requires. */
export function brokerLine(a: BrokerProfile): string {
  const { licensedName, licence, disclaimer } = brokerLicence(a);
  const who = [licensedName || a.name, a.brokerage, licence].filter(Boolean).join(" · ");
  return disclaimer && !who.includes(disclaimer) ? `${who}\n${disclaimer}` : who;
}

/** Caption with the licence line at the end. Safe to call twice. */
export function withBrokerLine(caption: string, a: BrokerProfile): string {
  const line = brokerLine(a);
  if (!line || caption.includes(line)) return caption;
  return caption.trim() ? `${caption.trim()}\n\n${line}` : line;
}

// ── Writer used when there's no AI key, or the AI call fails ───────────────

export function mockBrokerScript(req: ScriptRequest): ScriptResult {
  const i = req.inputs;
  const city = (i.area || req.area || "").split(",")[0].trim();
  const place = city || "your area";
  const keyword = (i.keyword || "").trim().toUpperCase();
  const cta = keyword
    ? `Comment ${keyword} or send me a message, and I'll walk you through it.`
    : "Send me a message and I'll walk you through it.";
  const tag = city ? [`#${city.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()}`] : [];
  const base = (hashtags: string[]) => ({ hashtags: ["#mortgagebroker", ...hashtags, ...tag], disclosure: "" });
  const end = (s: string) => (s && !/[.!?…\]]$/.test(s.trim()) ? `${s.trim()}.` : s.trim());
  const join = (...s: (string | undefined)[]) => s.map((x) => end(x || "")).filter(Boolean).join(" ");

  switch (req.videoType) {
    case "video-agent": {
      const p = (i.prompt || "").trim();
      const first = p.split(/[!?\n]|\.(?!\d)/)[0]?.trim() || "A quick mortgage update";
      return { ...base(["#mortgagetips"]), hook: end(first), script: join(p || "Here's a quick mortgage update", cta), caption: join(first, cta) };
    }
    case "breaking-news": {
      const what = i.topic || "There's news worth knowing if you have a mortgage";
      return {
        ...base(["#mortgagenews"]),
        hook: end(what),
        script: join(what, i.facts, i.take || "Before you change anything, check whether it touches your mortgage at all", cta),
        caption: join(what, i.take, cta),
        onScreen: (i.topic || "WHAT IT MEANS FOR YOUR MORTGAGE").toUpperCase(),
      };
    }
    case "market-update":
      return {
        ...base(["#mortgagerates"]),
        hook: `Here's what's moving in ${place}, and what it means for your mortgage.`,
        script: join(`Here's what's moving in ${place}, and what it means for your mortgage`, i.stat, i.take || "It decides how much you need to borrow and how fast you need to be ready", cta),
        caption: join(`${place} rate and market update`, i.stat, i.take, cta),
        onScreen: `${place.toUpperCase()}: WHAT IT MEANS FOR YOUR MORTGAGE`,
      };
    case "data-reel":
      return {
        ...base(["#housingmarket"]),
        hook: `${place} by the numbers, for anyone with a mortgage.`,
        script: join(`${place} by the numbers, for anyone with a mortgage`, i.headline, (i.numbers || "").replace(/\n+/g, ". "), i.take, cta),
        caption: join(i.headline || `${place} by the numbers`, i.take, cta),
        onScreen: (i.headline || "BY THE NUMBERS").toUpperCase(),
      };
    case "meet-the-agent":
      return {
        ...base(["#mortgagetips"]),
        hook: `Hi, I'm ${req.agentName.split(" ")[0]}, and I help people with their mortgages.`,
        script: join(`Hi, I'm ${req.agentName.split(" ")[0]}, and I help people with their mortgages`, i.years ? `I've been doing this for ${i.years}` : "", i.specialty ? `The people I help most: ${i.specialty}` : "", i.note, cta),
        caption: join("Nice to meet you", i.specialty, i.note, cta),
      };
    default: {
      const topic = i.topic || "Here's a mortgage question I hear all the time";
      return {
        ...base([req.videoType === "client-moment" ? "#homeowners" : "#mortgagetips"]),
        hook: end(topic),
        script: join(topic, i.angle || "The short answer depends on your income, your debts and your plans", cta),
        caption: join(topic, i.angle, cta),
        onScreen: (i.topic || "MORTGAGE QUESTION").toUpperCase(),
      };
    }
  }
}
