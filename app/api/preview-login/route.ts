import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Review shortcut for Peter: signs in as the owner account and opens the
// dashboard. Works ONLY on Vercel preview deployments (never production or
// local), only until the expiry below, and only with the right token. Only the
// token's SHA-256 is stored here. Previews are also behind Vercel sign-in.
const TOKEN_SHA256 = "17892db834495b70e7d32b59bd668c2a825ab5776438b9a0f0af78883e4c93cc";
const EXPIRES = new Date("2026-12-19T00:00:00Z");

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("t") ?? "";
  const given = createHash("sha256").update(token).digest();
  const ok =
    process.env.VERCEL_ENV === "preview" &&
    Date.now() < EXPIRES.getTime() &&
    timingSafeEqual(given, Buffer.from(TOKEN_SHA256, "hex"));
  if (!ok) return NextResponse.json({ error: "not available" }, { status: 404 });

  const owner = await prisma.agent.findFirst({ where: { isOwner: true }, orderBy: { createdAt: "asc" } });
  if (!owner) return NextResponse.json({ error: "no owner account" }, { status: 404 });
  await createSession(owner.id);
  return NextResponse.redirect(new URL("/dashboard", req.url));
}
