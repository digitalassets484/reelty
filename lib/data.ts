import { prisma } from "./db";
import type { ContentItem, SocialAccount, WeeklyScript } from "./mock-data";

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
};

export type DashboardData = {
  /** True when Vercel Blob is configured; otherwise uploads run in demo mode and nothing is stored. */
  storageEnabled: boolean;
  agent: AccountView;
  content: ContentItem[];
  socials: SocialAccount[];
  weekly: Pick<WeeklyScript, "id" | "tag" | "title" | "hook" | "caption">[];
};

export async function getDashboardData(agentId: string): Promise<DashboardData | null> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: {
      socials: true,
      content: { orderBy: { createdAt: "desc" } },
      weeklyScripts: { orderBy: { weekOf: "desc" } },
    },
  });
  if (!agent) return null;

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
  };
}
