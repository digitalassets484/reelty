import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { canProduce } from "@/lib/access";
import { ensureWeekPlan } from "@/lib/assistant";

export const runtime = "nodejs";
export const maxDuration = 300;

// Thursday release: write next week's plan (scripts, design options, tour asks)
// for every agent, so they have Thu to Sunday 9pm to review. Agents who already
// have a plan for the coming lock are left alone.
// Secured by CRON_SECRET (Vercel Cron sends it as a Bearer token).
function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

async function run(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  // Unpaid, overdue and ended accounts get no new plan until they pay.
  const agents = (await prisma.agent.findMany()).filter(canProduce);
  let planned = 0;
  const failed: string[] = [];
  for (const agent of agents) {
    try {
      await ensureWeekPlan(agent);
      planned++;
    } catch (e) {
      console.error("[weekly-drop] plan failed for", agent.id, e);
      failed.push(agent.id);
    }
  }
  return NextResponse.json({ ok: true, agents: agents.length, planned, failed, at: new Date().toISOString() });
}

export async function GET(req: Request) {
  return run(req);
}
export async function POST(req: Request) {
  return run(req);
}
