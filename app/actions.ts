"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { checkoutTarget, planById } from "@/lib/billing";
import { hashPassword, verifyPassword, createSession, clearSession } from "@/lib/auth";
import { BRAND } from "@/lib/brand";

export type AuthState = { error?: string };

export async function signupAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Email and password are required." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };

  const existing = await prisma.agent.findUnique({ where: { email } });
  if (existing) return { error: "An account with that email already exists." };

  const agent = await prisma.agent.create({
    data: {
      email,
      name: name || email.split("@")[0],
      brokerage: "",
      passwordHash: await hashPassword(password),
      twinStatus: "none",
      billingStatus: "unpaid", // no dashboard until they pick a plan and pay
    },
  });

  await createStarterData(agent.id);
  await createSession(agent.id);

  // Pay first, then the onboarding questionnaire. No plan picked yet: choose one.
  const planId = String(formData.get("plan") ?? "").toLowerCase();
  if (planById(planId)) {
    const origin = headers().get("origin") || "http://localhost:4200";
    const target = await checkoutTarget(agent.id, planId, origin);
    if (target) redirect(target);
  }
  redirect("/choose-plan");
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const agent = await prisma.agent.findUnique({ where: { email } });
  if (!agent || !agent.passwordHash || !(await verifyPassword(password, agent.passwordHash))) {
    return { error: "Wrong email or password." };
  }
  await createSession(agent.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  clearSession();
  redirect("/login");
}

// Give brand-new accounts a welcome note and a sample draft. Their first weekly
// plan is written on first dashboard load (lib/assistant.ts ensureWeekPlan).
async function createStarterData(agentId: string) {
  await prisma.activity.create({
    data: {
      agentId,
      kind: "info",
      text: `Welcome to ${BRAND.name}. I wrote your first weekly plan. Review it in This week, and set your city and time zone in Settings.`,
    },
  });

  await prisma.contentItem.create({
    data: {
      agentId,
      kind: "video",
      title: "Welcome — Meet the Agent",
      typeLabel: "Meet the Agent",
      status: "draft",
      caption: "Hi, I'm your local real estate agent. Here's how I can help you buy or sell with confidence.",
      platforms: "instagram,facebook",
      thumb: "from-rose-500 to-pink-600",
    },
  });
}
