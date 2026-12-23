import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/assistant";

export const runtime = "nodejs";

// GHL workflow webhook: a keyword comment or DM came in (and GHL already sent
// the auto-reply). Adds the lead to the agent's Leads inbox.
// Auth: header "x-contentdouble-secret" must equal GHL_WEBHOOK_SECRET.
// The old "x-reelty-secret" header still works for GHL workflows set up before the rename.
// Body: { agentEmail, name, handle?, platform?, source?: "comment"|"dm", keyword?, message, replied?: "auto"|"ai" }
export async function POST(req: Request) {
  const secret = process.env.GHL_WEBHOOK_SECRET;
  const sent = req.headers.get("x-contentdouble-secret") ?? req.headers.get("x-reelty-secret");
  if (!secret || sent !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const s = (k: string, max = 200) => (typeof body[k] === "string" ? (body[k] as string).trim().slice(0, max) : "");
  const email = s("agentEmail").toLowerCase();
  const agent = email ? await prisma.agent.findUnique({ where: { email } }) : null;
  if (!agent) return NextResponse.json({ error: "agent not found" }, { status: 404 });

  const replied = s("replied");
  const lead = await prisma.lead.create({
    data: {
      agentId: agent.id,
      name: s("name") || "New lead",
      handle: s("handle"),
      platform: s("platform") || "instagram",
      source: s("source") === "dm" ? "dm" : "comment",
      keyword: s("keyword") || null,
      message: s("message", 2000) || "(no message)",
      status: replied === "ai" ? "ai_replied" : replied === "auto" ? "auto_replied" : "new",
    },
  });
  await logActivity(agent.id, "lead", `New lead: ${lead.name}${lead.keyword ? ` commented "${lead.keyword}"` : ""}${replied ? ", and I already replied" : ""}.`);
  return NextResponse.json({ ok: true, id: lead.id });
}
