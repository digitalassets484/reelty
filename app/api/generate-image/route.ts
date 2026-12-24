import { NextResponse } from "next/server";
import { imageGenProvider } from "@/lib/integrations";
import { getCurrentAgent } from "@/lib/auth";
import { hasAccess } from "@/lib/access";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const agent = await getCurrentAgent();
  if (!agent) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!hasAccess(agent)) return NextResponse.json({ error: "payment-required" }, { status: 402 });

  const { prompt } = await req.json().catch(() => ({ prompt: "" }));
  if (!prompt) return NextResponse.json({ error: "no-prompt" }, { status: 400 });

  if (!imageGenProvider) return NextResponse.json({ error: "no-gemini" }, { status: 503 });

  const r = await imageGenProvider.generate(prompt);
  if (!r.imageUrl) return NextResponse.json({ error: "generation-failed" }, { status: 502 });
  return NextResponse.json({ imageUrl: r.imageUrl });
}
