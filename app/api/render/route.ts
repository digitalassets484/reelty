import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionAgentId } from "@/lib/auth";
import { videoProvider } from "@/lib/integrations";
import { VIDEO_TYPES } from "@/lib/mock-data";
import { canProduce } from "@/lib/access";
import { audienceOf } from "@/lib/audience";
import { bannedClaims } from "@/lib/broker";
import { creditSummary, ensureWeekPlan, logActivity } from "@/lib/assistant";
import { CONTENT_TYPES, creditsFor, type ContentTypeKey } from "@/lib/plans";

export const runtime = "nodejs";

// "Make a video" types → the content type (and credit price) in lib/plans.ts.
// Anything not listed is an avatar video (voice-over on Starter, which has no avatar).
const VIDEO_TO_CONTENT: Record<string, ContentTypeKey> = {
  "client-moment": "client-moment",
  "hosted-home-tour": "tour",
  "property-tour": "tour",
  "premium-tour": "premium-tour",
  "market-update": "market-update",
  "data-reel": "market-update",
  "breaking-news": "breaking-news",
};

function contentTypeFor(videoType: string, plan: string): ContentTypeKey {
  return VIDEO_TO_CONTENT[videoType] ?? (plan === "Starter" ? "voiceover" : "avatar");
}

// Renders the video, charges it to this week's credits (the same pool as the
// weekly plan), and saves it to the library and to this week's plan as an extra.
// Rejects with 402 when this week's free credits don't cover it.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const {
    durationSec = 45,
    script = "",
    title = "New video",
    typeLabel = "Video",
    caption = "",
    thumb = "from-brand to-brand-dark",
    videoType = "",
  } = body;

  const agentId = await getSessionAgentId();
  if (!agentId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent) return NextResponse.json({ error: "no agent" }, { status: 404 });

  if (!canProduce(agent)) return NextResponse.json({ error: "payment", message: "Your last payment didn't go through. Update your card and you can make videos again." }, { status: 403 });

  // Plan-gated types (e.g. Premium Tour is Pro-only).
  const vt = VIDEO_TYPES.find((v) => v.id === videoType);
  if (vt?.plans && !vt.plans.includes(agent.plan)) {
    return NextResponse.json({ error: "plan", requires: vt.plans }, { status: 403 });
  }

  const claims = audienceOf(agent) === "broker" ? bannedClaims(`${title}\n${script}\n${caption}`) : [];
  if (claims.length) {
    return NextResponse.json({ error: "claims", message: `Please reword: I can't post ${claims.join(" or ")} for a mortgage broker.` }, { status: 422 });
  }

  const type = contentTypeFor(String(videoType), agent.plan);
  const cost = creditsFor(type, agent.plan);
  const lock = await ensureWeekPlan(agent);
  const items = await prisma.planItem.findMany({ where: { agentId, weekOf: lock } });
  const left = Math.max(0, creditSummary(agent, items).available);
  if (cost > left) {
    return NextResponse.json({ error: "no-credits", cost, creditsLeft: left }, { status: 402 });
  }

  // Real render happens here when HeyGen is wired; mock for now.
  const job = await videoProvider.render({ script, avatarId: "twin_default", durationSec });
  await videoProvider.getJob(job.jobId);

  const socials = await prisma.socialAccount.findMany({ where: { agentId, connected: true } });
  const platforms = socials.length ? socials.map((s) => s.platform).join(",") : "instagram,facebook";

  const item = await prisma.contentItem.create({
    data: { agentId, kind: "video", title, typeLabel, status: "ready", caption, platforms, thumb },
  });

  await prisma.planItem.create({
    data: {
      agentId,
      weekOf: lock,
      slot: "extra",
      contentType: type,
      title: String(title).slice(0, 120),
      script: String(script),
      caption: String(caption),
      credits: cost,
      status: "ready",
      contentId: item.id,
    },
  });
  await logActivity(agentId, "credit", `Made ${String(title).slice(0, 80)} (${CONTENT_TYPES[type].label}, ${cost} credits).`);

  return NextResponse.json({ ok: true, contentId: item.id, cost, creditsLeft: left - cost });
}
