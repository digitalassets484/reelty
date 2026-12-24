import { audienceOf, type Audience } from "./audience";
import { brokerLicence } from "./broker";
import { prisma } from "./db";
import type { ContentItem, SocialAccount, WeeklyScript } from "./mock-data";
import { ensureWeekPlan, creditSummary, needsYou, type CreditSummary, type NeedsYou } from "./assistant";
import { planDef, type PlanDef } from "./plans";
import { formatLocal, nextLock, safeZone, stageAt, type Stage } from "./zone";

export type PlanItemView = {
  id: string;
  slot: string;
  contentType: string;
  title: string;
  hook: string;
  script: string;
  caption: string;
  onScreen: string;
  source: string;
  credits: number;
  borrowed: number;
  status: string;
  needs: string | null;
  options: { label: string; note: string }[];
  choice: number | null;
  note: string | null;
  autoPicked: boolean;
};

export type LeadView = {
  id: string;
  name: string;
  handle: string;
  platform: string;
  source: string;
  keyword: string | null;
  message: string;
  status: string;
  createdAt: string;
};

export type RequestView = {
  id: string;
  prompt: string;
  kind: string;
  contentType: string | null;
  title: string;
  reply: string;
  credits: number;
  status: string;
  createdAt: string;
};

export type WeekView = {
  lockAt: string; // ISO, Sunday 9pm in the agent's zone
  lockLabel: string; // "Sun, Dec 20, 9:00 PM"
  stage: Stage;
  items: PlanItemView[];
};

export type AccountView = {
  id: string;
  name: string;
  email: string;
  isOwner: boolean;
  brokerage: string;
  niche: string;
  plan: string;
  creditsTotal: number;
  creditsUsed: number;
  approveBeforePosting: boolean;
  twinStatus: "ready" | "training" | "none";
  twinClipUrl: string | null;
  logoUrl: string | null;
  headshotUrl: string | null;
  /** Instagram (or first) social handle, shown on picture posts. */
  handle: string;
  brand: { primary: string; secondary: string; logoLabel: string };
  /** Realtor or mortgage broker: decides content types, wording and samples. */
  audience: Audience;
  /** Mortgage brokers only: shown on posts. */
  licensedName: string;
  licence: string;
  city: string;
  country: string;
  timezone: string;
  aiRepliesOptIn: boolean;
  billingStatus: string;
  /** They pay through Stripe, so they can open its billing page. */
  canManageBilling: boolean;
};

export type DashboardData = {
  /** True when Vercel Blob is configured; otherwise uploads run in demo mode and nothing is stored. */
  storageEnabled: boolean;
  agent: AccountView;
  content: ContentItem[];
  socials: SocialAccount[];
  weekly: Pick<WeeklyScript, "id" | "tag" | "title" | "hook" | "caption">[];
  plan: PlanDef;
  week: WeekView;
  credits: CreditSummary;
  needsYou: NeedsYou[];
  leads: LeadView[];
  requests: RequestView[];
  activity: { id: string; kind: string; text: string; createdAt: string }[];
};

export async function getDashboardData(agentId: string): Promise<DashboardData | null> {
  const base = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!base) return null;
  const now = new Date();
  const tz = safeZone(base.timezone);
  // The plan is written on first load of the week. If that fails (AI or DB
  // hiccup), still show the dashboard; the next load or the Thursday job retries.
  let lock = nextLock(now, tz);
  try {
    lock = await ensureWeekPlan(base, now);
  } catch (e) {
    console.error("[dashboard] could not write the weekly plan:", e);
  }

  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: {
      socials: true,
      content: { orderBy: { createdAt: "desc" } },
      weeklyScripts: { orderBy: { weekOf: "desc" } },
      planItems: { where: { weekOf: lock }, orderBy: [{ slot: "desc" }, { createdAt: "asc" }] },
      leads: { orderBy: { createdAt: "desc" }, take: 100 },
      requests: { orderBy: { createdAt: "desc" }, take: 30 },
      activity: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!agent) return null;
  const lockLabel = formatLocal(lock, tz, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const audience = audienceOf(agent);
  const connectedSocials = agent.socials.filter((s) => s.connected).length;

  return {
    storageEnabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    agent: {
      id: agent.id,
      name: agent.name,
      email: agent.email,
      isOwner: agent.isOwner,
      brokerage: agent.brokerage,
      niche: agent.niche,
      plan: agent.plan,
      creditsTotal: agent.creditsTotal,
      creditsUsed: agent.creditsUsed,
      approveBeforePosting: agent.approveBeforePosting,
      twinStatus: agent.twinStatus as AccountView["twinStatus"],
      twinClipUrl: agent.twinClipUrl,
      logoUrl: agent.logoUrl,
      headshotUrl: agent.headshotUrl,
      handle:
        agent.socials.find((s) => s.platform === "instagram")?.handle ||
        agent.socials.find((s) => s.handle.startsWith("@"))?.handle ||
        "",
      brand: { primary: agent.brandPrimary, secondary: agent.brandSecondary, logoLabel: agent.logoLabel },
      audience,
      ...(({ licensedName, licence }) => ({ licensedName, licence }))(brokerLicence(agent)),
      city: agent.city,
      country: agent.country,
      timezone: tz,
      aiRepliesOptIn: agent.aiRepliesOptIn,
      billingStatus: agent.billingStatus,
      canManageBilling: Boolean(agent.stripeCustomerId),
    },
    content: agent.content.map((c) => ({
      id: c.id,
      kind: c.kind as ContentItem["kind"],
      title: c.title,
      typeLabel: c.typeLabel,
      status: c.status as ContentItem["status"],
      caption: c.caption,
      createdAt: c.createdAt.toISOString(),
      scheduledFor: c.scheduledFor ? c.scheduledFor.toISOString() : undefined,
      platforms: c.platforms ? c.platforms.split(",").filter(Boolean) : [],
      thumb: c.thumb,
      imageUrl: c.imageUrl ?? undefined,
    })),
    socials: agent.socials.map((s) => ({
      platform: s.platform as SocialAccount["platform"],
      handle: s.handle,
      connected: s.connected,
    })),
    weekly: agent.weeklyScripts.map((w) => ({
      id: w.id,
      tag: w.tag,
      title: w.title,
      hook: w.hook,
      caption: w.caption,
    })),
    plan: planDef(agent.plan, audience),
    week: {
      lockAt: lock.toISOString(),
      lockLabel,
      stage: stageAt(now, tz),
      items: sortPlan(agent.planItems, planDef(agent.plan, audience).mandatory).map((i) => ({
        id: i.id,
        slot: i.slot,
        contentType: i.contentType,
        title: i.title,
        hook: i.hook,
        script: i.script,
        caption: i.caption,
        onScreen: i.onScreen,
        source: i.source,
        credits: i.credits,
        borrowed: i.borrowed,
        status: i.status,
        needs: i.needs,
        options: parseOptions(i.options),
        choice: i.choice,
        note: i.note,
        autoPicked: i.autoPicked,
      })),
    },
    credits: creditSummary(agent, agent.planItems),
    needsYou: needsYou({
      agent,
      items: agent.planItems,
      readyPosts: agent.content.filter((c) => c.status === "ready").length,
      newLeads: agent.leads.filter((l) => l.status === "new" || l.status === "auto_replied" || l.status === "ai_replied").length,
      connectedSocials,
      lockLabel,
    }),
    leads: agent.leads.map((l) => ({
      id: l.id,
      name: l.name,
      handle: l.handle,
      platform: l.platform,
      source: l.source,
      keyword: l.keyword,
      message: l.message,
      status: l.status,
      createdAt: l.createdAt.toISOString(),
    })),
    requests: agent.requests.map((r) => ({
      id: r.id,
      prompt: r.prompt,
      kind: r.kind,
      contentType: r.contentType,
      title: r.title,
      reply: r.reply,
      credits: r.credits,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    activity: agent.activity.map((a) => ({ id: a.id, kind: a.kind, text: a.text, createdAt: a.createdAt.toISOString() })),
  };
}

function parseOptions(raw: string | null): { label: string; note: string }[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map((o) => ({ label: String(o.label ?? ""), note: String(o.note ?? "") })) : [];
  } catch {
    return [];
  }
}

/** Weekly pieces in the plan's order (local update first), then extras oldest first. */
function sortPlan<T extends { slot: string; contentType: string; createdAt: Date }>(items: T[], order: string[]): T[] {
  const rank = (i: T) => (i.slot === "extra" ? 1000 : order.indexOf(i.contentType) === -1 ? 999 : order.indexOf(i.contentType));
  return [...items].sort((a, b) => rank(a) - rank(b) || a.createdAt.getTime() - b.createdAt.getTime());
}
