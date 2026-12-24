// The agent's virtual assistant: plans the week, keeps the credit math,
// turns plain-language asks into work, and lists what it needs from the agent.
// Server only.
import type { Agent, PlanItem } from "@prisma/client";
import { prisma } from "./db";
import { assistantText } from "./integrations/assistant";
import { contentType, creditsFor, planDef, canOrder, type ContentTypeKey } from "./plans";
import { nextLock, safeZone, zonedParts } from "./zone";
import { answerText, clientBrief, parseAnswers } from "./onboarding";
import { audienceOf, type Audience } from "./audience";
import {
  BROKER_MARKET_TOPICS,
  BROKER_MOMENT_TOPICS,
  BROKER_QUESTION_TOPICS,
  brokerDesignOptions,
  brokerLicence,
  brokerRules,
  brokerTopics,
  countryOf,
} from "./broker";
import { writeScriptFor } from "./script-writer";
import { BRAND } from "./brand";

// ── Credits ────────────────────────────────────────────────────────────────

export type CreditSummary = {
  weekly: number; // plan allowance
  rollover: number; // carried in from earlier weeks
  borrowedIn: number; // drawn early last week, comes off this week
  allowance: number; // weekly + rollover - borrowedIn
  committed: number; // planned this week (paid from this week)
  available: number; // allowance - committed
  borrowedOut: number; // this week's items drawn from next week
};

export function creditSummary(agent: Agent, items: Pick<PlanItem, "credits" | "borrowed">[]): CreditSummary {
  const weekly = planDef(agent.plan).weeklyCredits;
  const allowance = weekly + agent.creditsRollover - agent.creditsBorrowed;
  const committed = items.reduce((n, i) => n + i.credits - i.borrowed, 0);
  const borrowedOut = items.reduce((n, i) => n + i.borrowed, 0);
  return {
    weekly,
    rollover: agent.creditsRollover,
    borrowedIn: agent.creditsBorrowed,
    allowance,
    committed,
    available: allowance - committed,
    borrowedOut,
  };
}

// ── Weekly plan ────────────────────────────────────────────────────────────

// Each topic: a short title, a spoken opening line and the angle (used by Claude
// as the brief, and read as-is by the mock writer). {city} / {niche} are filled in.
const LOCAL_TOPICS = [
  { title: "{city} market numbers this month", topic: "The new {city} market numbers just came out", angle: "Here's what they actually mean if you're buying or selling right now." },
  { title: "A new community opening in {city}", topic: "There's a new community opening up in {city}", angle: "Here's who it's for and what it really costs to get in." },
  { title: "The new spot everyone in {city} is talking about", topic: "Everyone in {city} is talking about this new spot", angle: "And it quietly makes the whole area a better place to live." },
  { title: "{city} jobs news and your home's value", topic: "{city} just got some big jobs news", angle: "Here's how news like this shows up in home prices." },
  { title: "What's happening in {city} this week", topic: "Here's what's happening around {city} this week", angle: "Plus the real estate angle most people miss." },
];

const NICHE_TOPICS = [
  { topic: "The question buyers ask me most about {niche}", angle: "Here's my honest answer, with a real example from {city}." },
  { topic: "The {niche} mistake that costs people the most money", angle: "Here's how to avoid it, step by step." },
  { topic: "Why {niche} is worth a serious look right now", angle: "Three reasons, all specific to {city}." },
  { topic: "What most people get wrong about {niche}", angle: "And what to do instead." },
];

/** Week number since epoch, used to rotate topics week to week. */
function weekIndex(lock: Date): number {
  return Math.floor(lock.getTime() / (7 * 24 * 3600 * 1000));
}

function holidaySoon(lock: Date, country: string): string | null {
  const y = lock.getUTCFullYear();
  const list: [string, Date][] = [
    ["New Year", new Date(Date.UTC(y + (lock.getUTCMonth() === 11 ? 1 : 0), 0, 1))],
    ["Valentine's Day", new Date(Date.UTC(y, 1, 14))],
    ["St. Patrick's Day", new Date(Date.UTC(y, 2, 17))],
    [country === "US" ? "Independence Day" : "Canada Day", new Date(Date.UTC(y, 6, country === "US" ? 4 : 1))],
    ["Halloween", new Date(Date.UTC(y, 9, 31))],
    ["Christmas", new Date(Date.UTC(y, 11, 25))],
  ];
  // The plan posts in the week after the lock; flag holidays up to 8 days out.
  for (const [name, d] of list) {
    const diff = (d.getTime() - lock.getTime()) / 86400000;
    if (diff >= 0 && diff <= 8) return name;
  }
  return null;
}

function designOptions(lock: Date, agent: Agent) {
  const holiday = holidaySoon(lock, agent.country);
  const opts = audienceOf(agent) === "broker" ? brokerDesignOptions(agent.country) : [
    { label: "Seller tip carousel", note: "3 slides, your headshot + logo on the last slide" },
    { label: "Local market snapshot", note: `${agent.city} numbers in your brand colours` },
    { label: "Buyer myth vs. fact", note: "Bold quote card with your contact details" },
  ];
  if (holiday) opts[2] = { label: `${holiday} greeting`, note: "Holiday design with your details and logo" };
  return opts;
}

// A slow AI call must never hold up the agent's page: fall back after 7s.
const SCRIPT_TIMEOUT_MS = 7000;

type Draft = Omit<PlanItem, "id" | "agentId" | "createdAt" | "updatedAt" | "weekOf">;

/** First topic, starting at `start`, whose title isn't already in this week's plan. */
function pickTopic<T>(list: T[], start: number, titleOf: (t: T) => string, used: Set<string>): T {
  for (let k = 0; k < list.length; k++) {
    const t = list[(start + k) % list.length];
    if (!used.has(titleOf(t))) return t;
  }
  return list[start % list.length];
}

async function draftFor(
  agent: Agent,
  type: ContentTypeKey,
  slot: "mandatory" | "extra",
  lock: Date,
  n: number,
  prompt?: string,
  used: Set<string> = new Set(),
): Promise<Draft> {
  const audience = audienceOf(agent);
  const def = contentType(type, audience)!;
  const credits = creditsFor(type, agent.plan);
  const niche = (agent.niche || "real estate").toLowerCase();
  const wk = weekIndex(lock);
  const base: Draft = {
    slot,
    contentType: type,
    title: def.label,
    hook: "",
    script: "",
    caption: "",
    onScreen: "",
    source: "",
    credits,
    borrowed: 0,
    status: "review",
    needs: null,
    options: null,
    choice: null,
    note: null,
    autoPicked: false,
    contentId: null,
  };

  if (type === "marketing") {
    return { ...base, title: "Pick this week's design", options: JSON.stringify(designOptions(lock, agent)), status: "review" };
  }
  if (type === "gallery" || type === "picture") {
    return { ...base, title: prompt ? cap(prompt, 60) : def.label, needs: def.needs ?? null, status: def.needs ? "needs_input" : "review", note: prompt ?? null };
  }
  if (type === "footage-edit") {
    return { ...base, title: prompt ? cap(prompt, 60) : def.label, needs: def.needs ?? null, status: "needs_input", note: prompt ?? null };
  }
  if ((type === "tour" || type === "premium-tour") && !prompt) {
    return { ...base, title: `${def.label}: add a listing`, needs: def.needs ?? null, status: "needs_input" };
  }

  let inputs: Record<string, string>;
  let title: string;
  let source = "";
  let videoType = def.scriptType ?? "talking-head";
  if (prompt) {
    videoType = "video-agent";
    inputs = { prompt };
    title = cap(prompt, 60);
  } else if (audience === "broker") {
    const b = brokerInputs(agent, type, wk + n, used);
    inputs = b.inputs;
    title = b.title;
    source = b.source;
  } else if (type === "local-update") {
    const fill = (x: string) => x.replaceAll("{city}", agent.city);
    const t = pickTopic(LOCAL_TOPICS, wk + n, (x) => fill(x.title), used);
    inputs = { topic: fill(t.topic), angle: fill(t.angle), area: agent.city };
    title = fill(t.title);
    source = `Numbers from your local real estate board; story from ${agent.city} news. We check every fact before production.`;
  } else if (type === "breaking-news") {
    inputs = { area: agent.city, topic: "made headlines this week", facts: "we'll drop in the week's top local story, checked against the news before production.", take: "it can change what your home is worth and how fast it sells" };
    title = `${agent.city} breaking news`;
    source = `Picked from this week's ${agent.city} news. We confirm the story is current before production.`;
  } else if (type === "market-update") {
    inputs = { area: agent.city, stat: "this month's benchmark price and days on market", take: "what it means right now" };
    title = `${agent.city} market update`;
    source = "Numbers from your local real estate board.";
  } else {
    const fill = (x: string) => x.replaceAll("{niche}", niche).replaceAll("{city}", agent.city);
    const t = pickTopic(NICHE_TOPICS, wk + n, (x) => cap(fill(x.topic), 70), used);
    inputs = { topic: fill(t.topic), angle: fill(t.angle) };
    title = cap(fill(t.topic), 70);
  }

  used.add(title);
  const s = await writeScriptFor(agent, videoType, inputs, SCRIPT_TIMEOUT_MS);
  return { ...base, title, hook: s.hook, script: s.script, caption: s.caption, onScreen: s.onScreen ?? "", source: [s.notice, source].filter(Boolean).join(" ") };
}

/** What a mortgage broker's weekly video is about. Topics live in lib/broker.ts. */
function brokerInputs(agent: Agent, type: ContentTypeKey, turn: number, used: Set<string>): { inputs: Record<string, string>; title: string; source: string } {
  const answers = parseAnswers(agent.onboarding);
  const ownKeyword = answerText(answers.keyword);
  const bank = countryOf(agent.country) === "US" ? "the Federal Reserve" : "the Bank of Canada";

  if (type === "breaking-news") {
    return {
      inputs: {
        area: agent.city,
        topic: `There's a story making headlines in ${agent.city} this week, and it matters if you have a mortgage`,
        facts: "[This week's top local story goes here, checked against the news before production.]",
        take: "Before you change anything, find out whether it touches your payment or your next move",
        keyword: ownKeyword,
      },
      title: `${agent.city} news for homeowners`,
      source: `Picked from this week's ${agent.city} news. We confirm the story is current before production.`,
    };
  }
  if (type === "market-update") {
    return {
      inputs: { area: agent.city, take: "Prices decide how much you need to borrow, and how fast homes sell decides how ready your financing has to be", keyword: ownKeyword },
      title: `${agent.city} housing numbers this month`,
      source: "We add this month's numbers from the local real estate board before production.",
    };
  }
  const list = type === "local-update" ? BROKER_MARKET_TOPICS : type === "client-moment" ? BROKER_MOMENT_TOPICS : BROKER_QUESTION_TOPICS;
  const focus = Array.isArray(answers.niches) ? answers.niches : [];
  const t = pickTopic(brokerTopics(list, { country: agent.country, city: agent.city, focus }), turn, (x) => x.title, used);
  return {
    inputs: { topic: t.topic, angle: t.angle, area: agent.city, keyword: ownKeyword || t.keyword },
    title: t.title,
    source:
      type === "local-update"
        ? `Rate news from ${bank}, housing numbers from the local real estate board. We check every fact before production.`
        : type === "client-moment"
          ? "Told as a common situation, not a real client. Have a client story you're allowed to share? Ask for changes and I'll use it."
          : "",
  };
}

function cap(s: string, n: number) {
  const t = s.trim().replace(/\s+/g, " ");
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
}

/** Make sure the agent has a plan for the coming production lock. Returns the lock date. */
export async function ensureWeekPlan(agent: Agent, now = new Date()): Promise<Date> {
  const tz = safeZone(agent.timezone);
  const lock = nextLock(now, tz);
  const existing = await prisma.planItem.count({ where: { agentId: agent.id, weekOf: lock } });
  if (existing > 0) return lock;

  const mandatory = planDef(agent.plan, audienceOf(agent)).mandatory;
  const used = new Set<string>(); // so two videos in one week never share a topic
  const drafts = await Promise.all(mandatory.map((t, i) => draftFor(agent, t, "mandatory", lock, i, undefined, used)));
  // Re-check: another request may have created the plan while we drafted.
  if ((await prisma.planItem.count({ where: { agentId: agent.id, weekOf: lock } })) > 0) return lock;
  await prisma.planItem.createMany({ data: drafts.map((d) => ({ ...d, agentId: agent.id, weekOf: lock })) });
  await logActivity(agent.id, "script", `Wrote next week's plan: ${drafts.length} pieces, ready for your review.`);
  return lock;
}

export async function addPlanItem(agent: Agent, type: ContentTypeKey, lock: Date, opts: { prompt?: string; borrow?: number } = {}) {
  const existing = await prisma.planItem.findMany({ where: { agentId: agent.id, weekOf: lock }, select: { title: true } });
  const d = await draftFor(agent, type, "extra", lock, existing.length, opts.prompt, new Set(existing.map((e) => e.title)));
  return prisma.planItem.create({ data: { ...d, borrowed: opts.borrow ?? 0, agentId: agent.id, weekOf: lock } });
}

export async function logActivity(agentId: string, kind: string, text: string) {
  await prisma.activity.create({ data: { agentId, kind, text } });
}

// ── Plain-language requests ────────────────────────────────────────────────

export type Interpretation = {
  kind: "video" | "picture" | "footage-edit" | "cma" | "question";
  contentType: ContentTypeKey | null;
  title: string;
};

/** Same idea for mortgage brokers: no listings, tours or CMAs, and rate words mean a rate update. */
function interpretBroker(prompt: string, plan: string): Interpretation {
  const p = prompt.toLowerCase().trim();
  const says = (re: RegExp) => re.test(p);
  if (says(/\bfootage\b|\bmy clips?\b|raw video|\bedit my\b|\bcut my\b|\bi filmed\b/)) {
    return { kind: "footage-edit", contentType: "footage-edit", title: "Edit your footage" };
  }
  const asks = /\?$/.test(p) || /^(how|what|when|why|where|who|can|do|does|is|are|should|will)\b/.test(p);
  if (asks && !says(/\b(make|create|script|film|record|write|post|design)\b/)) return { kind: "question", contentType: null, title: "Question" };
  if (says(/\b(picture|graphic|flyer|quote|holiday|design|carousel|checklist|image)\b|^post\b|\bpost (for|about|to|that)\b/)) return { kind: "picture", contentType: "picture", title: "Picture post" };
  if (says(/\bbreaking\b|\bnews\b/)) return { kind: "video", contentType: "breaking-news", title: "Breaking news" };
  if (says(/\bhousing numbers\b|\bmarket (update|report|numbers|stats)\b|\bbenchmark\b/)) return { kind: "video", contentType: "market-update", title: "Local housing numbers" };
  if (says(/\brate (update|decision|announcement|change|cut|hike)s?\b|\bbank of canada\b|\bthe fed\b/)) return { kind: "video", contentType: "local-update", title: "Rate update" };
  if (says(/\bclient (story|moment)\b|\bstory about\b/)) return { kind: "video", contentType: "client-moment", title: "Client moment" };
  return { kind: "video", contentType: canOrder("avatar", plan, "broker") ? "avatar" : "voiceover", title: "Video" };
}

export function interpret(prompt: string, plan: string, audience: Audience = "realtor"): Interpretation {
  if (audience === "broker") return interpretBroker(prompt, plan);
  const p = prompt.toLowerCase();
  const has = (...words: string[]) => words.some((w) => p.includes(w));
  const pick = (t: ContentTypeKey, fallback: ContentTypeKey): ContentTypeKey => (canOrder(t, plan) ? t : fallback);

  if (has("cma", "comparative market", "listing presentation", "listing appointment", "seller meeting", "pricing a home", "price my")) {
    return { kind: "cma", contentType: "cma", title: "CMA prep" };
  }
  if (has("footage", "my clips", "raw video", "edit my", "cut my", "i filmed", "my video")) {
    return { kind: "footage-edit", contentType: "footage-edit", title: "Edit your footage" };
  }
  if (has("premium", "cinematic")) return { kind: "video", contentType: pick("premium-tour", "tour"), title: "Premium tour" };
  if (has("tour", "walkthrough", "walk through", "walk-through")) return { kind: "video", contentType: "tour", title: "Property tour" };
  if (has("gallery", "carousel")) return { kind: "picture", contentType: "gallery", title: "Photo gallery" };
  if (has("market update", "stats", "numbers", "benchmark", "market report")) return { kind: "video", contentType: "market-update", title: "Market update" };
  if (has("breaking", "news")) return { kind: "video", contentType: "breaking-news", title: "Breaking news" };
  if (has("picture", "graphic", "flyer", "post for", "open house", "just sold", "just listed post", "quote", "holiday", "design")) {
    return { kind: "picture", contentType: "picture", title: "Picture post" };
  }
  const isQuestion = /\?\s*$/.test(prompt.trim()) || /^(how|what|when|why|where|who|can|do|does|is|are|should|will)\b/.test(p.trim());
  if (isQuestion && !has("make", "create", "script", "film", "record", "write")) {
    return { kind: "question", contentType: null, title: "Question" };
  }
  return { kind: "video", contentType: pick("avatar", "voiceover"), title: "Video" };
}

function vaSystem(agent: Agent) {
  const audience = audienceOf(agent);
  const plan = planDef(agent.plan, audience);
  const brief = clientBrief(agent.onboarding);
  const broker = audience === "broker";
  return `You are ${BRAND.name}, a virtual assistant for ${broker ? "mortgage broker" : "real estate agent"} ${agent.name} (${agent.brokerage || "brokerage not set"}) in ${agent.city}, ${agent.country === "US" ? "USA" : "Canada"}. ${broker ? "Focus" : "Niche"}: ${agent.niche}.
Plan: ${plan.key}, ${plan.weeklyCredits} credits a week. Each week we make: ${plan.mandatory.map((t) => contentType(t, audience)!.label).join(", ")}.
Weekly cycle: scripts out Thursday/Friday, the ${broker ? "broker" : "agent"} reviews until Sunday 9pm their time, we produce overnight, Monday they approve posts.
Answer in plain, friendly sentences, short. No markdown headings. Never invent market numbers: say where the number would come from (${broker ? "the central bank or the local board" : "the local board"}) instead.${broker ? `\nIf they ask for post wording:\n${brokerRules(countryOf(agent.country))}` : ""}${brief ? `\nAbout the ${broker ? "broker" : "agent"} (from their onboarding):\n${brief}` : ""}`;
}

const CANNED: [RegExp, (a: Agent) => string][] = [
  [/credit/, (a) => `You get ${planDef(a.plan).weeklyCredits} credits every week on ${planDef(a.plan).key}. Your weekly content is paid first, the rest is yours for extras, and anything unused rolls over. Credits refresh Sunday at 9pm, your time.`],
  [/deadline|sunday|when.*(due|lock)|production/, () => "Review and pick by Sunday 9pm your time. Anything you haven't touched by then, I'll pick for you so nothing is late. Production runs overnight and Monday you just approve posts."],
  [/lead|dm|comment/, (a) => planDef(a.plan).autoResponders
    ? "When someone comments one of your keywords, I reply publicly and send them a DM, then the lead shows up in Leads for you to follow up."
    : "Keyword auto-replies come with Growth and Pro. On Starter, comments and DMs go to your socials as usual."],
  [/post|schedule|approve/, () => "Everything lands in your Library on Monday. Approve each post and it's scheduled to your socials. You can change the date or caption before approving."],
];

export async function answerQuestion(agent: Agent, prompt: string): Promise<string> {
  if (assistantText) {
    try {
      const t = await assistantText(vaSystem(agent), prompt);
      if (t) return t;
    } catch (e) {
      console.error("[assistant] Claude answer failed:", e);
    }
  }
  const p = prompt.toLowerCase();
  const hit = CANNED.find(([re]) => re.test(p));
  return hit
    ? hit[1](agent)
    : `Good question. I've passed it to the ${BRAND.name} team and they'll get back to you within a business day. Meanwhile, I can ${audienceOf(agent) === "broker" ? "make videos and picture posts, or edit your footage" : "make videos, picture posts, edit your footage, or prep a CMA"}: just ask.`;
}

export async function cmaOutline(agent: Agent, prompt: string): Promise<string> {
  if (assistantText) {
    try {
      const t = await assistantText(
        vaSystem(agent),
        `Prepare a CMA plan and listing-presentation outline for this request: "${prompt}". List the comparables to pull (criteria, not invented addresses), adjustments to consider, a suggested price-range method, and a 6-slide presentation outline. Keep it under 250 words, plain text with short numbered lines.`,
      );
      if (t) return t;
    } catch (e) {
      console.error("[assistant] Claude CMA failed:", e);
    }
  }
  return [
    `Here's your CMA plan for: ${cap(prompt, 120)}`,
    "1. Comparables: pull 3 to 6 sales from the last 90 days within 1 km, same property type, ±15% size, ±10 years built. Add 2 to 3 active and 1 to 2 expired listings as context.",
    "2. Adjust for size, bedrooms and baths, garage, basement finish, lot and condition.",
    "3. Price range: adjusted sold comps set the range; actives show the competition; expireds show the ceiling.",
    "4. Presentation outline: (1) About you and your results, (2) The market right now from your local board, (3) The comps and adjustments, (4) Recommended price range, (5) Your marketing plan: videos, tours, socials, (6) Next steps and timeline.",
    "Send me the address and I'll draft the slides' wording.",
  ].join("\n");
}

// ── What the assistant needs from the agent ───────────────────────────────

export type NeedsYou = { id: string; title: string; detail: string; href: string; urgent?: boolean };

export function needsYou(input: {
  agent: Agent;
  items: PlanItem[];
  readyPosts: number;
  newLeads: number;
  connectedSocials: number;
  lockLabel: string;
}): NeedsYou[] {
  const { agent, items, readyPosts, newLeads, connectedSocials, lockLabel } = input;
  const out: NeedsYou[] = [];
  // Connecting socials is the first thing a newly opened dashboard asks for.
  if (connectedSocials === 0) out.push({ id: "socials", title: "Connect your socials", detail: "So approved posts go out automatically.", href: "/dashboard/settings#socials", urgent: true });
  const toReview = items.filter((i) => i.status === "review" && i.contentType !== "marketing");
  const toPick = items.filter((i) => i.contentType === "marketing" && i.choice === null && i.status === "review");
  const needsInput = items.filter((i) => i.status === "needs_input");

  if (readyPosts > 0) out.push({ id: "posts", title: `Approve ${readyPosts} post${readyPosts > 1 ? "s" : ""}`, detail: "Ready in your Library. Approve and they go out on schedule.", href: "/dashboard/library", urgent: true });
  if (toReview.length) out.push({ id: "review", title: `Review ${toReview.length} script${toReview.length > 1 ? "s" : ""}`, detail: `Approve or ask for changes by ${lockLabel}.`, href: "/dashboard/week" });
  if (toPick.length) out.push({ id: "pick", title: toPick.length > 1 ? `Pick ${toPick.length} designs` : "Pick your design", detail: `3 options ready. If you don't pick by ${lockLabel}, I'll choose.`, href: "/dashboard/week" });
  for (const i of needsInput) {
    const listing = ["tour", "premium-tour", "gallery"].includes(i.contentType);
    const what = i.title.replace(/: add a listing$/, "");
    const detail = listing
      ? i.slot === "extra"
        ? `For "${what}". Send it by ${lockLabel}, or remove the extra.`
        : `For "${what}". No listing this week? Swap it for another video.`
      : `For "${what}". Send it by ${lockLabel}, or remove it to get the credits back.`;
    out.push({ id: `in-${i.id}`, title: `Send ${i.needs ?? "details"}`, detail, href: "/dashboard/week" });
  }
  if (newLeads > 0) out.push({ id: "leads", title: `${newLeads} new lead${newLeads > 1 ? "s" : ""}`, detail: "People who asked for info. A quick personal reply wins them.", href: "/dashboard/leads", urgent: true });
  if (planDef(agent.plan).avatar && agent.twinStatus === "none") out.push({ id: "twin", title: "Record your avatar clip", detail: "A short clip of you talking becomes your digital twin.", href: "/dashboard/settings" });
  if (audienceOf(agent) === "broker" && !brokerLicence(agent).licence) {
    out.push({ id: "licence", title: "Add your licence details", detail: "Your registered name and licence or NMLS numbers go on every post.", href: "/dashboard/settings#licence", urgent: true });
  }
  if (!agent.logoUrl) out.push({ id: "logo", title: "Upload your logo", detail: "It goes on every design and video.", href: "/dashboard/settings" });
  return out;
}

export function zoneNow(agent: Agent, now = new Date()) {
  return zonedParts(now, safeZone(agent.timezone));
}
