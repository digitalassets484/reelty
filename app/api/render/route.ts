import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionAgentId } from "@/lib/auth";
import { videoProvider } from "@/lib/integrations";
import { VIDEO_TYPES } from "@/lib/mock-data";
import { canProduce } from "@/lib/access";
import { audienceOf } from "@/lib/audience";
import { bannedClaims } from "@/lib/broker";

export const runtime = "nodejs";

// Renders the avatar video, meters a credit, and saves it to the library.
// Rejects with 402 when the agent is out of credits.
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

  const cost = durationSec > 60 ? 2 : 1;
  if (agent.creditsUsed + cost > agent.creditsTotal) {
    return NextResponse.json(
      { error: "no-credits", creditsLeft: agent.creditsTotal - agent.creditsUsed },
      { status: 402 },
    );
  }

  // Real render happens here when HeyGen is wired; mock for now.
  const job = await videoProvider.render({ script, avatarId: "twin_default", durationSec });
  await videoProvider.getJob(job.jobId);

  const socials = await prisma.socialAccount.findMany({ where: { agentId, connected: true } });
  const platforms = socials.length ? socials.map((s) => s.platform).join(",") : "instagram,facebook";

  const item = await prisma.contentItem.create({
    data: { agentId, kind: "video", title, typeLabel, status: "ready", caption, platforms, thumb },
  });

  const updated = await prisma.agent.update({
    where: { id: agentId },
    data: { creditsUsed: agent.creditsUsed + cost },
  });

  return NextResponse.json({
    ok: true,
    contentId: item.id,
    creditsUsed: updated.creditsUsed,
    creditsTotal: updated.creditsTotal,
    creditsLeft: updated.creditsTotal - updated.creditsUsed,
  });
}
