// Plans, weekly credits and the content catalog the assistant plans with.
// One place to change numbers: the dashboard, the weekly plan generator and
// the credit checks all read from here.
// Source: Peter's locked packages (Nov 16) + his Dec 14 decisions.

import type { Audience } from "./audience";

export type PlanKey = "Starter" | "Growth" | "Pro";

export type ContentTypeKey =
  | "local-update"
  | "avatar"
  | "voiceover"
  | "breaking-news"
  | "market-update"
  | "tour"
  | "premium-tour"
  | "client-moment"
  | "marketing"
  | "gallery"
  | "picture"
  | "footage-edit"
  | "cma";

export type ContentTypeDef = {
  key: ContentTypeKey;
  label: string;
  /** Credits per piece. Avatar-style videos cost less on Starter (voice-over, no avatar). */
  credits: number | ((plan: PlanKey) => number);
  /** One line the agent sees. */
  blurb: string;
  /** Script template id in lib/content-templates.ts (null = no script, e.g. designs). */
  scriptType: string | null;
  /** What we need from the agent before production. */
  needs?: string;
  /** Plans that can order it. Omitted = all. */
  plans?: PlanKey[];
  /** True when the credit number is an estimate (final price ladder still open). */
  estimate?: boolean;
  kind: "video" | "picture" | "help";
  /** Who can order it. Omitted = everyone. */
  audience?: Audience;
  /** Wording for mortgage brokers, where it differs. */
  broker?: Partial<Pick<ContentTypeDef, "label" | "blurb">>;
};

const avatarCost = (plan: PlanKey) => (plan === "Starter" ? 5 : 15);

export const CONTENT_TYPES: Record<ContentTypeKey, ContentTypeDef> = {
  "local-update": {
    key: "local-update",
    label: "Local update",
    credits: avatarCost,
    blurb: "City news, market numbers, new spots in town. Facts from your local board and news.",
    scriptType: "talking-head",
    broker: { label: "Rate and market update", blurb: "Rate news and local market numbers, explained in under a minute." },
    kind: "video",
  },
  avatar: {
    key: "avatar",
    label: "Avatar video",
    credits: avatarCost,
    blurb: "You, on camera, on a topic that fits your niche.",
    scriptType: "talking-head",
    plans: ["Growth", "Pro"],
    broker: { blurb: "You, on camera, answering a real borrower question." },
    kind: "video",
  },
  voiceover: {
    key: "voiceover",
    label: "Voice-over video",
    credits: 5,
    blurb: "Your voice over photos and footage (up to 45s).",
    scriptType: "talking-head",
    kind: "video",
  },
  "breaking-news": {
    key: "breaking-news",
    label: "Breaking news",
    credits: 5,
    blurb: "A trending local story and what it means for owners and buyers.",
    scriptType: "breaking-news",
    broker: { blurb: "A trending local story and what it means for anyone with a mortgage." },
    kind: "video",
  },
  "market-update": {
    key: "market-update",
    label: "Market update",
    credits: 10,
    blurb: "This month's numbers from your local board, explained simply.",
    scriptType: "market-update",
    broker: { label: "Local housing numbers", blurb: "This month's numbers from the local board, and what they mean for a mortgage." },
    kind: "video",
  },
  tour: {
    key: "tour",
    label: "Property tour",
    credits: 15,
    blurb: "A walkthrough of a listing from your footage or photos.",
    scriptType: "property-tour",
    needs: "listing link + footage or photos",
    audience: "realtor",
    kind: "video",
  },
  "premium-tour": {
    key: "premium-tour",
    label: "Premium cinematic tour",
    credits: 30,
    blurb: "Cinematic camera moves made from your listing photos.",
    scriptType: "premium-tour",
    needs: "listing link + 7 best photos",
    plans: ["Pro"],
    audience: "realtor",
    kind: "video",
  },
  // Takes the tour's place for mortgage brokers, at the same credit cost.
  "client-moment": {
    key: "client-moment",
    label: "Client moment video",
    credits: 15,
    blurb: "A renewal, a first home, a refinance. One situation, explained start to finish.",
    scriptType: "client-moment",
    audience: "broker",
    kind: "video",
  },
  marketing: {
    key: "marketing",
    label: "Marketing design",
    credits: 5,
    blurb: "Pick 1 of 3 ready designs. We add your photo, details, logo and colours.",
    scriptType: null,
    kind: "picture",
  },
  gallery: {
    key: "gallery",
    label: "Photo gallery",
    credits: 5,
    blurb: "A swipeable carousel of a listing's best photos.",
    scriptType: null,
    needs: "listing photos",
    audience: "realtor",
    kind: "picture",
  },
  picture: {
    key: "picture",
    label: "Picture post",
    credits: 5,
    blurb: "Just listed, open house, just sold, tip or quote.",
    scriptType: null,
    broker: { blurb: "A tip, a quote, a reminder or a holiday post." },
    kind: "picture",
  },
  "footage-edit": {
    key: "footage-edit",
    label: "Edit my footage",
    credits: 15,
    blurb: "Send raw clips. We cut them into a tour or talking-head reel.",
    scriptType: null,
    needs: "your raw clips",
    estimate: true,
    broker: { blurb: "Send raw clips. We cut them into a talking-head reel." },
    kind: "video",
  },
  cma: {
    key: "cma",
    label: "CMA prep",
    credits: 0,
    blurb: "A CMA plan and listing-presentation outline for a seller meeting.",
    scriptType: null,
    audience: "realtor",
    kind: "help",
  },
};

export type PlanDef = {
  key: PlanKey;
  price: number; // monthly, CAD and USD at the same number
  weeklyCredits: number;
  avatar: boolean;
  /** The weekly content we always make. Paid first from the weekly credits. */
  mandatory: ContentTypeKey[];
  /** Selling Social design picks included each week. */
  designPicks: number;
  autoResponders: boolean;
  aiReplies: boolean; // Pro, and only if the agent opts in
  perks: string[];
};

export const PLAN_DEFS: Record<PlanKey, PlanDef> = {
  Starter: {
    key: "Starter",
    price: 100,
    weeklyCredits: 50,
    avatar: false,
    mandatory: ["local-update", "voiceover", "tour", "breaking-news", "marketing"],
    designPicks: 1,
    autoResponders: false,
    aiReplies: false,
    perks: ["Voice-over videos (no avatar)", "Weekly local update", "1 design pick a week"],
  },
  Growth: {
    key: "Growth",
    price: 250,
    weeklyCredits: 100,
    avatar: true,
    mandatory: ["local-update", "avatar", "tour", "breaking-news", "marketing"],
    designPicks: 1,
    autoResponders: true,
    aiReplies: false,
    perks: ["Your avatar, polished edits", "Keyword auto-replies", "1 design pick a week"],
  },
  Pro: {
    key: "Pro",
    price: 350,
    weeklyCredits: 150,
    avatar: true,
    mandatory: ["local-update", "avatar", "premium-tour", "breaking-news", "marketing", "marketing"],
    designPicks: 2,
    autoResponders: true,
    aiReplies: true,
    perks: ["Premium cinematic tours", "AI replies to DMs and comments (opt-in)", "2 design picks a week", "Priority 24h extras", "Monthly performance report"],
  },
};

/** The plan as this client sees it. Brokers get no listing tours: see brokerWeek. */
export function planDef(plan: string, audience: Audience = "realtor"): PlanDef {
  const def = PLAN_DEFS[(plan as PlanKey)] ?? PLAN_DEFS.Growth;
  if (audience !== "broker") return def;
  return {
    ...def,
    mandatory: brokerWeek(def.mandatory),
    perks: def.perks.map((p) => (/tour/i.test(p) ? "The most credits for extra videos" : p === "Weekly local update" ? "Weekly rate and market update" : p)),
  };
}

/** Swap tours for the same credits: a tour is one client moment; a premium tour (30) is a client moment plus an avatar video. */
function brokerWeek(week: ContentTypeKey[]): ContentTypeKey[] {
  return week.flatMap((t): ContentTypeKey[] => (t === "tour" ? ["client-moment"] : t === "premium-tour" ? ["client-moment", "avatar"] : [t]));
}

/** A content type in this client's wording. Unknown keys return undefined. */
export function contentType(type: string, audience: Audience = "realtor"): ContentTypeDef | undefined {
  const def = CONTENT_TYPES[type as ContentTypeKey];
  return def && audience === "broker" && def.broker ? { ...def, ...def.broker } : def;
}

export function creditsFor(type: ContentTypeKey, plan: string): number {
  const def = CONTENT_TYPES[type];
  if (!def) return 0;
  return typeof def.credits === "function" ? def.credits(planDef(plan).key) : def.credits;
}

export function canOrder(type: ContentTypeKey, plan: string, audience: Audience = "realtor"): boolean {
  const def = CONTENT_TYPES[type];
  return Boolean(def) && (!def.audience || def.audience === audience) && (!def.plans || def.plans.includes(planDef(plan).key));
}

function available(plan: string, audience: Audience): ContentTypeDef[] {
  return (Object.keys(CONTENT_TYPES) as ContentTypeKey[]).filter((k) => canOrder(k, plan, audience)).map((k) => contentType(k, audience)!);
}

/** Types the agent can add as extras this week (help items excluded). */
export function extrasFor(plan: string, audience: Audience = "realtor"): ContentTypeDef[] {
  return available(plan, audience).filter((t) => t.kind !== "help");
}

/** Same-cost swaps for a mandatory slot (e.g. a tour for an agent with no listing this week). */
export function swapsFor(type: ContentTypeKey, plan: string, audience: Audience = "realtor"): ContentTypeDef[] {
  const cost = creditsFor(type, plan);
  return available(plan, audience).filter(
    (t) => t.key !== type && t.kind === "video" && creditsFor(t.key, plan) <= cost && t.key !== "footage-edit",
  );
}

/** One-time setup fee (USD/CAD, same number), charged on a client's first payment only. */
export const SETUP_FEE = 200;
