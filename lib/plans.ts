// Plans, weekly credits and the content catalog the assistant plans with.
// One place to change numbers: the dashboard, the weekly plan generator and
// the credit checks all read from here.
// Source: Peter's locked packages (Nov 16) + his Dec 14 decisions.

export type PlanKey = "Starter" | "Growth" | "Pro";

export type ContentTypeKey =
  | "local-update"
  | "avatar"
  | "voiceover"
  | "breaking-news"
  | "market-update"
  | "tour"
  | "premium-tour"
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
};

const avatarCost = (plan: PlanKey) => (plan === "Starter" ? 5 : 15);

export const CONTENT_TYPES: Record<ContentTypeKey, ContentTypeDef> = {
  "local-update": {
    key: "local-update",
    label: "Local update",
    credits: avatarCost,
    blurb: "City news, market numbers, new spots in town. Facts from your local board and news.",
    scriptType: "talking-head",
    kind: "video",
  },
  avatar: {
    key: "avatar",
    label: "Avatar video",
    credits: avatarCost,
    blurb: "You, on camera, on a topic that fits your niche.",
    scriptType: "talking-head",
    plans: ["Growth", "Pro"],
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
    kind: "video",
  },
  "market-update": {
    key: "market-update",
    label: "Market update",
    credits: 10,
    blurb: "This month's numbers from your local board, explained simply.",
    scriptType: "market-update",
    kind: "video",
  },
  tour: {
    key: "tour",
    label: "Property tour",
    credits: 15,
    blurb: "A walkthrough of a listing from your footage or photos.",
    scriptType: "property-tour",
    needs: "listing link + footage or photos",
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
    kind: "picture",
  },
  picture: {
    key: "picture",
    label: "Picture post",
    credits: 5,
    blurb: "Just listed, open house, just sold, tip or quote.",
    scriptType: null,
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
    kind: "video",
  },
  cma: {
    key: "cma",
    label: "CMA prep",
    credits: 0,
    blurb: "A CMA plan and listing-presentation outline for a seller meeting.",
    scriptType: null,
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

export function planDef(plan: string): PlanDef {
  return PLAN_DEFS[(plan as PlanKey)] ?? PLAN_DEFS.Growth;
}

export function creditsFor(type: ContentTypeKey, plan: string): number {
  const def = CONTENT_TYPES[type];
  if (!def) return 0;
  return typeof def.credits === "function" ? def.credits(planDef(plan).key) : def.credits;
}

export function canOrder(type: ContentTypeKey, plan: string): boolean {
  const def = CONTENT_TYPES[type];
  return Boolean(def) && (!def.plans || def.plans.includes(planDef(plan).key));
}

/** Types the agent can add as extras this week (help items excluded). */
export function extrasFor(plan: string): ContentTypeDef[] {
  return Object.values(CONTENT_TYPES).filter((t) => t.kind !== "help" && canOrder(t.key, plan));
}

/** Same-cost swaps for a mandatory slot (e.g. a tour for an agent with no listing this week). */
export function swapsFor(type: ContentTypeKey, plan: string): ContentTypeDef[] {
  const cost = creditsFor(type, plan);
  return Object.values(CONTENT_TYPES).filter(
    (t) => t.key !== type && t.kind === "video" && canOrder(t.key, plan) && creditsFor(t.key, plan) <= cost && t.key !== "footage-edit",
  );
}

/** One-time setup fee (USD/CAD, same number), charged on a client's first payment only. */
export const SETUP_FEE = 200;
