"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentAgent } from "@/lib/auth";
import { startOnboardingAfterPayment } from "@/lib/billing";
import { PLANS } from "@/lib/mock-data";

async function requireOwner() {
  const me = await getCurrentAgent();
  if (!me?.isOwner) throw new Error("forbidden");
  return me;
}

export async function setClientPlan(agentId: string, planId: string) {
  await requireOwner();
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan) return;
  await prisma.agent.update({
    where: { id: agentId },
    data: { plan: plan.name, creditsTotal: plan.weeklyCredits },
  });
  revalidatePath(`/admin/clients/${agentId}`);
  revalidatePath("/admin/clients");
  revalidatePath("/admin");
}

export async function resetClientCredits(agentId: string) {
  await requireOwner();
  await prisma.agent.update({ where: { id: agentId }, data: { creditsUsed: 0 } });
  revalidatePath(`/admin/clients/${agentId}`);
  revalidatePath("/admin");
}

/**
 * Onboarding done and their GHL sub-account is in: open the client's dashboard.
 * Their first prompt there is to connect their socials.
 */
export async function openClientDashboard(agentId: string) {
  await requireOwner();
  const a = await prisma.agent.findUnique({ where: { id: agentId }, select: { onboardingStage: true } });
  if (!a || a.onboardingStage === "live") return;
  await prisma.agent.update({ where: { id: agentId }, data: { onboardingStage: "live" } });
  await prisma.activity.create({
    data: { agentId, kind: "info", text: "Your dashboard is open. First step: connect your socials so approved posts go out automatically." },
  });
  revalidatePath(`/admin/clients/${agentId}`);
  revalidatePath("/admin/clients");
}

/** Let a client in without Stripe, e.g. a guest or someone who paid another way. */
export async function grantAccess(agentId: string) {
  await requireOwner();
  await prisma.agent.update({ where: { id: agentId }, data: { billingStatus: "active" } });
  await startOnboardingAfterPayment(agentId);
  revalidatePath(`/admin/clients/${agentId}`);
  revalidatePath("/admin/clients");
}
