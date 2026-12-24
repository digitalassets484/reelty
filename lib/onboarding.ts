// The paid-client onboarding questionnaire: the first thing a client sees after
// paying. One list of questions drives the form, the server-side cleanup, the
// admin view and the brief the script writer reads, so a question is added in
// one place.
//
// Stages (Agent.onboardingStage):
//   questionnaire  paid, filling in the questionnaire + uploads
//   setup          submitted; we plan their first week and wait for their GHL
//                  sub-account. They see a "we're setting things up" screen.
//   live           dashboard open. First prompt: connect their socials.

import type { UploadKind } from "./uploads";
import { audienceForRole, BROKER_ROLE, type Audience } from "./audience";

export type OnboardingStage = "questionnaire" | "setup" | "live";

export type FieldType = "text" | "textarea" | "select" | "multi" | "color";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
  /** Only shown on these plans. Omitted = every plan. */
  plans?: ("Starter" | "Growth" | "Pro")[];
  /** Only asked of this audience. Omitted = everyone. */
  audience?: Audience;
  /** Wording and options for mortgage brokers, where they differ. */
  broker?: Partial<Pick<Field, "label" | "hint" | "placeholder" | "options" | "required">>;
};

export type Step = {
  key: string;
  title: string;
  intro: string;
  broker?: { title?: string; intro?: string };
  fields: Field[];
};

export const ROLES = ["Realtor", BROKER_ROLE, "Home builder", "Other"];

/** What brokers can focus on. Topics in lib/broker.ts match these names. */
const BROKER_FOCUS = ["Renewals", "First-time buyers", "Refinancing and equity", "Self-employed borrowers", "Debt consolidation", "Realtor partners", "Investors", "New construction", "Newcomers", "Commercial", "FHA and VA loans (US)"];

export const SOCIAL_FIELDS: { key: string; platform: string; label: string; placeholder: string }[] = [
  { key: "instagram", platform: "instagram", label: "Instagram", placeholder: "@yourhandle" },
  { key: "facebook", platform: "facebook", label: "Facebook page", placeholder: "Page name or link" },
  { key: "tiktok", platform: "tiktok", label: "TikTok", placeholder: "@yourhandle" },
  { key: "youtube", platform: "youtube", label: "YouTube", placeholder: "@yourchannel" },
  { key: "linkedin", platform: "linkedin", label: "LinkedIn", placeholder: "Profile link" },
];

export const STEPS: Step[] = [
  {
    key: "you",
    title: "You and your business",
    intro: "How you show up on every video and post.",
    fields: [
      { key: "displayName", label: "Your name on your content", type: "text", required: true, placeholder: "Peter", hint: "How you introduce yourself on camera. A first name is fine." },
      { key: "role", label: "What do you do?", type: "select", required: true, options: ROLES },
      { key: "brokerage", label: "Brokerage or company", type: "text", required: true, placeholder: "e.g. lpt realty", broker: { label: "Mortgage brokerage", placeholder: "Your brokerage's registered name" } },
      { key: "licensedName", label: "Your name as it appears on your licence", type: "text", required: true, audience: "broker", placeholder: "First and last name", hint: "Regulators ask for your registered name on your posts." },
      { key: "licence", label: "Licence or NMLS numbers", type: "text", required: true, audience: "broker", placeholder: "Your number, and your brokerage's number", hint: "Written the way they should appear on your posts. For example: Lic. M00000000 · Brokerage #00000, or NMLS #000000 · Company NMLS #000000." },
      { key: "tagline", label: "Your tagline or sign-off", type: "text", placeholder: "e.g. Your new build guy", broker: { placeholder: "e.g. Your renewal guide" }, hint: "The line you end videos with. Leave blank and we'll suggest one." },
      { key: "phone", label: "Phone number for your posts", type: "text", placeholder: "403-555-0123" },
      { key: "publicEmail", label: "Email for your posts", type: "text", placeholder: "you@yourbrokerage.com" },
      { key: "website", label: "Website or booking link", type: "text", placeholder: "https://" },
      { key: "years", label: "Years in the business", type: "select", options: ["Under 1", "1 to 3", "3 to 5", "5 to 10", "10+"] },
      { key: "disclaimer", label: "Anything your brokerage or regulator requires on every post?", type: "textarea", placeholder: "Licence number, brokerage name, \"Not intended to solicit buyers or sellers currently under contract\"…", hint: "We add it to every caption so you stay compliant.", broker: { placeholder: "Any extra line your regulator or brokerage wants, word for word", hint: "We add it under your name, brokerage and licence numbers on every caption." } },
    ],
  },
  {
    key: "market",
    title: "Your market",
    intro: "Your local updates, market numbers and holidays come from here.",
    fields: [
      { key: "city", label: "Main city", type: "text", required: true, placeholder: "Calgary" },
      { key: "secondaryCity", label: "Secondary city", type: "text", placeholder: "e.g. Airdrie", hint: "Another city you work in. We'll mix in its local updates too." },
      { key: "country", label: "Country", type: "select", required: true, options: ["Canada", "United States"] },
      { key: "timezone", label: "Time zone", type: "select", required: true, options: [] /* filled from lib/zone TIMEZONES */ },
      { key: "areas", label: "Neighbourhoods and communities you serve", type: "textarea", placeholder: "Seton, Mahogany, Cochrane, Airdrie…" },
      { key: "board", label: "Your local real estate board", type: "text", placeholder: "e.g. CREB, TRREB, GVR", hint: "Market numbers in your videos always come from your board or local news, never from us.", broker: { label: "The real estate board for your area", hint: "Housing numbers in your videos come from the board, and rate news from the central bank. Never from us." } },
      { key: "niches", label: "What do you focus on?", type: "multi", required: true, options: ["New builds", "Resale", "Luxury", "First-time buyers", "Investors", "Condos", "Acreages and rural", "Relocation", "Downsizers", "Pre-construction", "Mortgages and refinancing", "Commercial"], broker: { options: BROKER_FOCUS } },
      { key: "priceRange", label: "Typical price range", type: "select", audience: "realtor", options: ["Under $400k", "$400k to $700k", "$700k to $1M", "$1M to $2M", "$2M+", "It varies"] },
    ],
  },
  {
    key: "clients",
    title: "Your clients",
    intro: "So every script talks to the people you actually want to work with.",
    fields: [
      { key: "idealClient", label: "Describe your ideal client", type: "textarea", required: true, placeholder: "Young families moving up from a condo into their first new build, both working, want a good school nearby…", broker: { placeholder: "Families whose renewal is coming up in the next year, and first-time buyers who think they can't qualify…" } },
      { key: "faqs", label: "The 3 questions clients ask you most", type: "textarea", required: true, placeholder: "1. Do I need a realtor to buy from a builder?\n2. …", broker: { placeholder: "1. Should I just sign with my bank?\n2. How much can I borrow?\n3. …" } },
      { key: "different", label: "What makes you different from other agents?", type: "textarea", broker: { label: "What makes you different from the bank, and from other brokers?" }, placeholder: "What clients say about you, your background, what you do that others don't." },
      { key: "story", label: "A client story you're proud of", type: "textarea", placeholder: "Short is fine. We turn these into story videos (names left out).", broker: { hint: "Only share what your client is fine with. We leave names out." } },
      { key: "languages", label: "Languages you work in", type: "text", placeholder: "English, Punjabi…" },
    ],
  },
  {
    key: "voice",
    title: "Your style",
    intro: "How your content should sound and look.",
    fields: [
      { key: "tone", label: "Your tone (pick up to 3)", type: "multi", required: true, options: ["Friendly", "Professional", "Bold", "Funny", "Luxury", "Educational", "Straight-talking", "Calm and reassuring"] },
      { key: "camera", label: "How do you feel about being on camera?", type: "select", required: true, options: ["Put me on camera", "Sometimes, mix it up", "Prefer faceless content"] },
      { key: "topics", label: "Topics you love talking about", type: "textarea", placeholder: "Builder incentives, upgrades worth paying for, life in the suburbs…", broker: { placeholder: "Renewals, self-employed income, why the lowest payment isn't always the cheapest loan…" } },
      { key: "avoid", label: "Anything we should never say or post?", type: "textarea", placeholder: "No politics, no dancing, never mention competitor brokerages…" },
      { key: "admire", label: "Accounts whose content you like", type: "textarea", placeholder: "@someagent, @anotheragent", broker: { placeholder: "@somebroker, @anotherbroker" } },
      { key: "brandPrimary", label: "Main brand colour", type: "color" },
      { key: "brandSecondary", label: "Second brand colour", type: "color" },
    ],
  },
  {
    key: "socials",
    title: "Socials and listings",
    broker: { title: "Your socials" },
    intro: "Your handles go on your posts. You'll connect the accounts once your dashboard opens.",
    fields: [
      ...SOCIAL_FIELDS.map((s) => ({ key: s.key, label: s.label, type: "text" as const, placeholder: s.placeholder })),
      { key: "keyword", label: "A comment keyword for leads", type: "text", placeholder: "e.g. HOME", broker: { placeholder: "e.g. RENEW" }, hint: "When someone comments it, they get an automatic reply and land in your Leads.", plans: ["Growth", "Pro"] },
      { key: "listings", label: "Where can we see your current listings?", type: "text", audience: "realtor", placeholder: "Your website or MLS profile link" },
      { key: "ownFootage", label: "Do you film your own clips?", type: "select", options: ["Often, I'll send clips", "Sometimes", "Never, make it all for me"] },
    ],
  },
];

/** Files, asked for after the questionnaire is submitted (on the setup screen). Which slots show depends on the plan. */
export type UploadSlot = {
  kind: UploadKind;
  title: string;
  why: string;
  required: boolean;
  plans?: ("Starter" | "Growth" | "Pro")[];
  guide?: string[];
  script?: string;
};

export const UPLOAD_SLOTS: UploadSlot[] = [
  {
    kind: "headshot",
    title: "Headshot",
    why: "Goes on your picture posts. A clear, well-lit photo on a plain background works best.",
    required: true,
  },
  {
    kind: "logo",
    title: "Logo",
    why: "Your personal or brokerage logo, for every design and video. PNG with a transparent background is best.",
    required: false,
  },
  {
    kind: "twin-clip",
    title: "Avatar training video",
    why: "This becomes your digital twin: the AI version of you that presents your videos.",
    required: false,
    plans: ["Growth", "Pro"],
    guide: [
      "One continuous take, 1 to 2 minutes, no cuts. Stand still for 2 seconds at the start and end.",
      "Phone on a tripod or propped steady, at eye level. Frame yourself from the waist up, hands in view.",
      "Face a window or soft light. Never have a window or lamp behind you.",
      "Quiet room. Plain clothes with no logos or text.",
      "Talk to the lens in your own words, the way you talk to a client. Stumbles are fine: pause and carry on.",
      "1080p or 4K. If you can, film one upright (9:16) and one sideways (16:9) take.",
    ],
    script:
      "Not sure what to say? Talk about: who you are and what you do, why you love your area, and one tip you'd give a buyer or seller this year.",
  },
  {
    kind: "consent-clip",
    title: "Consent video",
    why: "A short clip of you on camera saying you agree to your avatar being made. Same outfit and spot as your training video, under 30 seconds.",
    required: false,
    plans: ["Growth", "Pro"],
    script:
      "Read this to the camera: \"Hi, I'm [your full name]. I give my permission for this footage to be used to create my AI avatar and voice, for videos made for my business.\"",
  },
  {
    kind: "voice-sample",
    title: "Voice recording",
    why: "Your videos on Starter are voiced in your own voice over photos and footage. A phone voice memo is fine.",
    required: false,
    plans: ["Starter"],
    guide: [
      "1 to 2 minutes of you talking naturally, in a quiet room. No music or other voices.",
      "Hold the phone about a hand's width from your mouth.",
    ],
    script: "Talk about who you are, what you love about your area, and a tip you'd give a buyer or seller.",
  },
];

export function slotsFor(plan: string, audience: Audience = "realtor"): UploadSlot[] {
  return UPLOAD_SLOTS.filter((s) => !s.plans || s.plans.includes(plan as "Starter")).map((s) =>
    audience === "broker" && s.script ? { ...s, script: s.script.replace("a buyer or seller", "someone buying or renewing") } : s,
  );
}

/** The step's title and intro in this client's wording. */
export function stepText(step: Step, audience: Audience): { title: string; intro: string } {
  return { title: step.title, intro: step.intro, ...(audience === "broker" ? step.broker : {}) };
}

/** The questions this client sees, in their wording. */
export function fieldsFor(step: Step, plan: string, audience: Audience = "realtor"): Field[] {
  return step.fields
    .filter((f) => (!f.plans || f.plans.includes(plan as "Starter")) && (!f.audience || f.audience === audience))
    .map((f) => (audience === "broker" && f.broker ? { ...f, ...f.broker } : f));
}

/** Drop focus picks that belong to the other audience, after someone changes their role. */
export function matchFocusToRole(a: Answers): Answers {
  if (!Array.isArray(a.niches)) return a;
  const field = STEPS.flatMap((s) => s.fields).find((f) => f.key === "niches")!;
  const options = (audienceForRole(a.role) === "broker" && field.broker?.options) || field.options!;
  return { ...a, niches: a.niches.filter((n) => options.includes(n)) };
}

export type Answers = Record<string, string | string[]>;

const MAX_LEN = 2000;

/** Keep only known questions, trimmed and capped; multi answers only from their options. */
export function cleanAnswers(raw: unknown, timezones: readonly string[]): Answers {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: Answers = {};
  for (const step of STEPS) {
    for (const f of step.fields) {
      const v = input[f.key];
      if (v === undefined || v === null) continue;
      if (f.type === "multi") {
        const arr = Array.isArray(v) ? v.map(String) : [];
        const options = [...f.options!, ...(f.broker?.options ?? [])];
        const allowed = arr.filter((x) => options.includes(x));
        out[f.key] = Array.from(new Set(allowed)).slice(0, f.key === "tone" ? 3 : options.length);
      } else if (f.type === "select") {
        const options = f.key === "timezone" ? timezones : f.options!;
        const s = String(v);
        if (options.includes(s)) out[f.key] = s;
      } else if (f.type === "color") {
        const s = String(v).trim();
        if (/^#[0-9a-fA-F]{6}$/.test(s)) out[f.key] = s.toUpperCase();
      } else {
        out[f.key] = String(v).trim().slice(0, MAX_LEN);
      }
    }
  }
  return out;
}

export function answerText(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v.join(", ");
  return (v ?? "").trim();
}

/** Required questions still empty, as labels. */
export function missingRequired(answers: Answers, plan: string): string[] {
  const out: string[] = [];
  const audience = audienceForRole(answers.role);
  for (const step of STEPS) {
    for (const f of fieldsFor(step, plan, audience)) {
      if (f.required && !answerText(answers[f.key])) out.push(f.label);
    }
  }
  return out;
}

export function parseAnswers(json: unknown): Answers {
  return json && typeof json === "object" && !Array.isArray(json) ? (json as Answers) : {};
}

/**
 * Short plain-text brief from the answers, handed to the script writer and the
 * assistant so every script fits the client. Empty when they haven't answered.
 */
export function clientBrief(json: unknown): string {
  const a = parseAnswers(json);
  const line = (label: string, key: string) => {
    const t = answerText(a[key]);
    return t ? `${label}: ${t.replace(/\s+/g, " ").slice(0, 400)}` : "";
  };
  return [
    line("Goes by", "displayName"),
    line("Role", "role"),
    line("Sign-off", "tagline"),
    line("Secondary city", "secondaryCity"),
    line("Areas served", "areas"),
    line("Local board (market numbers source)", "board"),
    line("Focus", "niches"),
    line("Price range", "priceRange"),
    line("Ideal client", "idealClient"),
    line("Questions clients ask most", "faqs"),
    line("What makes them different", "different"),
    line("Client story", "story"),
    line("Tone", "tone"),
    line("Topics they like", "topics"),
    line("Never say or post", "avoid"),
    line("Required compliance text", "disclaimer"),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Clients who paid but haven't finished onboarding can't reach the dashboard yet. */
export function isGated(agent: { isOwner: boolean; onboardingStage: string }): boolean {
  return !agent.isOwner && (agent.onboardingStage === "questionnaire" || agent.onboardingStage === "setup");
}
