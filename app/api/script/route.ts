import { NextResponse } from "next/server";
import { getCurrentAgent } from "@/lib/auth";
import { hasAccess } from "@/lib/access";
import { writeScriptFor } from "@/lib/script-writer";

export const runtime = "nodejs";

// Real Claude when ANTHROPIC_API_KEY is set, the built-in writer otherwise or
// when the API call fails (no billing credit yet, rate limit, outage), so the
// Video Agent never 500s on the user. Who it's for, and the rules that apply,
// come from the logged-in agent.
export async function POST(req: Request) {
  const agent = await getCurrentAgent();
  if (!agent) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasAccess(agent)) return NextResponse.json({ error: "payment-required" }, { status: 402 });
  const body = await req.json().catch(() => ({}));
  const raw = body.inputs && typeof body.inputs === "object" ? (body.inputs as Record<string, unknown>) : {};
  const inputs = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v ?? "").slice(0, 2000)]));
  return NextResponse.json(await writeScriptFor(agent, String(body.videoType ?? ""), inputs));
}
