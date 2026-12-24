import Stripe from "stripe";
import { PLANS, type Plan } from "./mock-data";

// Env-gated: real Stripe when STRIPE_SECRET_KEY is set, mock upgrade otherwise.
export const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);
export const stripe = stripeEnabled ? new Stripe(process.env.STRIPE_SECRET_KEY!) : null;

const PRICE_ENV: Record<string, string> = {
  starter: "STRIPE_PRICE_STARTER",
  growth: "STRIPE_PRICE_GROWTH",
  pro: "STRIPE_PRICE_PRO",
};

export function priceIdFor(planId: string): string {
  return process.env[PRICE_ENV[planId]] || "";
}

export function planById(planId: string): Plan | undefined {
  return PLANS.find((p) => p.id === planId);
}

/**
 * After a client pays: if they haven't done the onboarding questionnaire yet,
 * send them to it before the dashboard. Owners and clients who already
 * onboarded (e.g. changing plan later) are left alone.
 */
export async function startOnboardingAfterPayment(agentId: string) {
  const { prisma } = await import("./db");
  await prisma.agent.updateMany({
    where: { id: agentId, isOwner: false, onboardingSubmittedAt: null, onboardingStage: "live" },
    data: { onboardingStage: "questionnaire" },
  });
}

/**
 * Where to send the agent to pay for `planId`. With Stripe on, that's a Checkout
 * URL, or Settings with a message when checkout can't open (missing price id or
 * a Stripe error): a plan is never handed out without payment. With Stripe off
 * (local dev, previews) the plan is applied right away and the agent goes
 * straight to onboarding.
 */
export async function checkoutTarget(agentId: string, planId: string, origin: string, cancelPath = "/dashboard/settings"): Promise<string | null> {
  const plan = planById(planId);
  if (!plan) return null;
  if (stripeEnabled && stripe) {
    const failed = "/dashboard/settings?billing=error";
    const priceId = priceIdFor(planId);
    if (!priceId) {
      console.error(`[billing] no Stripe price id for plan "${planId}" (set ${PRICE_ENV[planId]})`);
      return failed;
    }
    try {
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        // Stripe fills in {CHECKOUT_SESSION_ID}; /onboarding verifies it, so the
        // client isn't stuck waiting for the webhook.
        success_url: `${origin}/onboarding?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${cancelPath}`,
        client_reference_id: agentId,
        metadata: { agentId, planId },
      });
      return session.url || failed;
    } catch (e) {
      console.error("[billing] stripe checkout failed:", e);
      return failed;
    }
  }
  const { prisma } = await import("./db");
  await prisma.agent.update({
    where: { id: agentId },
    data: { plan: plan.name, creditsTotal: plan.weeklyCredits, creditsUsed: 0 },
  });
  await startOnboardingAfterPayment(agentId);
  return "/onboarding";
}

/** Confirms a Checkout session from the success redirect belongs to this agent and is paid. */
export async function confirmCheckoutSession(agentId: string, sessionId: string): Promise<boolean> {
  if (!stripeEnabled || !stripe || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return false;
  try {
    const s = await stripe.checkout.sessions.retrieve(sessionId);
    const mine = s.client_reference_id === agentId || s.metadata?.agentId === agentId;
    const paid = s.status === "complete" && (s.payment_status === "paid" || s.payment_status === "no_payment_required");
    if (!mine || !paid) return false;
    const plan = s.metadata?.planId ? planById(s.metadata.planId) : null;
    const { prisma } = await import("./db");
    if (plan) {
      const current = await prisma.agent.findUnique({ where: { id: agentId }, select: { plan: true } });
      if (current?.plan !== plan.name) {
        await prisma.agent.update({ where: { id: agentId }, data: { plan: plan.name, creditsTotal: plan.weeklyCredits, creditsUsed: 0 } });
      }
    }
    await startOnboardingAfterPayment(agentId);
    return true;
  } catch (e) {
    console.error("[billing] could not confirm checkout session:", e);
    return false;
  }
}
