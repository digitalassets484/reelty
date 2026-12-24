import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { addPlanItem, creditSummary, ensureWeekPlan, logActivity } from "@/lib/assistant";
import { contentType, planDef, type ContentTypeKey } from "@/lib/plans";
import { canProduce } from "@/lib/access";
import { audienceOf } from "@/lib/audience";
import { withBrokerLine } from "@/lib/broker";

export const runtime = "nodejs";
export const maxDuration = 300;

// Runs daily at 08:00 UTC (Vercel Hobby allows daily crons only; that is after
// Sunday 9pm in every North American zone). On Vercel Pro, run it hourly. When an agent's Sunday 9pm (their time zone) has passed, lock
// that week's plan and hand it to production:
// - designs not picked: we pick the first option (Peter's rule: if they don't choose, we pick)
// - scripts not reviewed: approved as written; change requests go to the team with the note
// - weekly tours with no listing: swapped for an avatar (or voice-over) video so no credits are lost;
//   extras still waiting on the agent are dropped and refunded
// - unused credits roll over; credits borrowed this week come off next week
// Then next week's plan is created.
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

const OPEN = ["review", "changes", "approved", "needs_input"];
const THUMBS: Record<string, string> = {
  video: "from-brand to-brand-dark",
  picture: "from-emerald-500 to-teal-600",
};

async function run(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = new Date();
  const due = await prisma.planItem.findMany({
    where: { weekOf: { lte: now }, status: { in: OPEN } },
    select: { agentId: true, weekOf: true },
    distinct: ["agentId", "weekOf"],
  });

  let locked = 0;
  for (const { agentId, weekOf } of due) {
    const agent = await prisma.agent.findUnique({ where: { id: agentId } });
    if (!agent) continue;
    // Overdue or ended: leave the week as it is. The next run picks it up once they've paid.
    if (!canProduce(agent)) continue;
    const audience = audienceOf(agent);

    // Tours still waiting on a listing become a video we can make without one.
    const waiting = await prisma.planItem.findMany({ where: { agentId, weekOf, status: "needs_input" } });
    for (const w of waiting) {
      if (w.slot === "extra") {
        // An extra we can't make without the agent's input: drop it, credits come back.
        await prisma.planItem.delete({ where: { id: w.id } });
        await logActivity(agentId, "credit", `Nothing came in for "${w.title.replace(/: add a listing$/, "")}", so I dropped it. ${w.credits} credits back.`);
        continue;
      }
      const to: ContentTypeKey = planDef(agent.plan).avatar ? "avatar" : "voiceover";
      const fresh = await addPlanItem(agent, to, weekOf);
      await prisma.planItem.update({ where: { id: fresh.id }, data: { slot: w.slot, status: "approved", autoPicked: true } });
      await prisma.planItem.delete({ where: { id: w.id } });
      await logActivity(agentId, "production", `No listing came in for your ${contentType(w.contentType, audience)?.label.toLowerCase() ?? "tour"}, so I made it a ${contentType(to, audience)!.label.toLowerCase()} instead.`);
    }

    await prisma.planItem.updateMany({
      where: { agentId, weekOf, contentType: "marketing", choice: null, status: { in: OPEN } },
      data: { choice: 0, autoPicked: true },
    });

    const items = await prisma.planItem.findMany({ where: { agentId, weekOf, status: { in: OPEN } } });
    for (const i of items) {
      const def = contentType(i.contentType, audience);
      let title = i.title;
      if (i.contentType === "marketing" && i.options && i.choice !== null) {
        try {
          title = (JSON.parse(i.options) as { label: string }[])[i.choice]?.label ?? title;
        } catch {
          /* keep the plan title */
        }
      }
      const content = await prisma.contentItem.create({
        data: {
          agentId,
          kind: def?.kind === "picture" ? "picture" : "video",
          title,
          typeLabel: def?.label ?? i.contentType,
          style: i.contentType,
          status: "rendering",
          // Licence details go on every broker post, designs and hand-edited captions included.
          caption: audience === "broker" ? withBrokerLine(i.caption, agent) : i.caption,
          platforms: "instagram,facebook",
          thumb: THUMBS[def?.kind === "picture" ? "picture" : "video"],
        },
      });
      await prisma.planItem.update({ where: { id: i.id }, data: { status: "in_production", contentId: content.id } });
    }

    // Credits: roll over what's left; what was borrowed comes off next week.
    const all = await prisma.planItem.findMany({ where: { agentId, weekOf } });
    const sum = creditSummary(agent, all);
    await prisma.agent.update({
      where: { id: agentId },
      data: { creditsRollover: Math.max(0, sum.available), creditsBorrowed: sum.borrowedOut },
    });

    const autoPicked = all.filter((i) => i.autoPicked).length;
    await logActivity(
      agentId,
      "production",
      `Production started on ${items.length} pieces.${autoPicked ? ` I picked ${autoPicked} for you since the deadline passed.` : ""} ${Math.max(0, sum.available)} credits roll over.`,
    );
    await ensureWeekPlan(await prisma.agent.findUniqueOrThrow({ where: { id: agentId } }), now);
    locked++;
  }

  return NextResponse.json({ ok: true, locked, at: now.toISOString() });
}

export async function GET(req: Request) {
  return run(req);
}
export async function POST(req: Request) {
  return run(req);
}
