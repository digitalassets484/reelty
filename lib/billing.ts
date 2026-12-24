import type { Agent } from "@prisma/client";
import Stripe from "stripe";
import { hasAccess, type BillingStatus } from "./access";
import { SETUP_FEE } from "./plans";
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
 * URL, or back where they came from with a message when checkout can't open
 * (missing price id or a Stripe error): a plan is never handed out without
 * payment. Someone who already subscribes is switched on that subscription, so
 * they're never billed twice. With Stripe off (local dev, previews) the plan is applied right away
 * and the agent goes straight to onboarding.
 */
export async function checkoutTarget(agentId: string, planId: string, origin: string): Promise<string | null> {
  const plan = planById(planId);
  if (!plan) return null;
  const { prisma } = await import("./db");
  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent) return null;

  if (stripeEnabled && stripe) {
    const back = hasAccess(agent) ? "/dashboard/settings" : "/choose-plan";
    const priceId = priceIdFor(planId);
    if (!priceId) {
      console.error(`[billing] no Stripe price id for plan "${planId}" (set ${PRICE_ENV[planId]})`);
      return `${back}?billing=error`;
    }
    try {
      const current = await liveSubscriptionFor(agent);
      if (current) return await switchPlan(agent, current, plan, priceId, origin);

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }, ...(await setupFeeItems(agent, priceId))],
        // Stripe fills in {CHECKOUT_SESSION_ID}; /onboarding verifies it, so the
        // client isn't stuck waiting for the webhook.
        success_url: `${origin}/onboarding?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}${back}`,
        client_reference_id: agentId,
        metadata: { agentId, planId },
        subscription_data: { metadata: { agentId, planId } },
        ...(agent.stripeCustomerId ? { customer: agent.stripeCustomerId } : {}),
      });
      return session.url || `${back}?billing=error`;
    } catch (e) {
      console.error("[billing] stripe checkout failed:", e);
      return `${back}?billing=error`;
    }
  }
  await prisma.agent.update({
    where: { id: agentId },
    data: { plan: plan.name, creditsTotal: plan.weeklyCredits, creditsUsed: 0, billingStatus: "active" },
  });
  await startOnboardingAfterPayment(agentId);
  return "/onboarding";
}

/** The setup fee is for a client's first payment only: not for plan switches, or coming back after cancelling. */
export function owesSetupFee(agent: Pick<Agent, "stripeCustomerId">): boolean {
  return !agent.stripeCustomerId;
}

/** The fee as a one-time Checkout line. Stripe wants every line in one currency, so it follows the plan's price. */
async function setupFeeItems(agent: Agent, priceId: string): Promise<Stripe.Checkout.SessionCreateParams.LineItem[]> {
  if (!stripe || !owesSetupFee(agent)) return [];
  const { currency } = await stripe.prices.retrieve(priceId);
  return [{ quantity: 1, price_data: { currency, unit_amount: SETUP_FEE * 100, product_data: { name: "One-time setup fee" } } }];
}

/**
 * The agent's running subscription, if any. Normally the one we stored. The
 * search covers someone who paid but whose payment never reached us (closed the
 * tab before the webhook). Stripe can't mix AND and OR in one search, so the
 * status is checked here.
 */
async function liveSubscriptionFor(agent: Agent): Promise<Stripe.Subscription | null> {
  if (!stripe) return null;
  const live = (sub: Stripe.Subscription) => ["active", "trialing", "past_due"].includes(sub.status);
  if (agent.stripeSubscriptionId) {
    const sub = await stripe.subscriptions.retrieve(agent.stripeSubscriptionId);
    return live(sub) ? sub : null;
  }
  const found = await stripe.subscriptions.search({ query: `metadata['agentId']:'${agent.id.replace(/[^a-zA-Z0-9_-]/g, "")}'`, limit: 20 });
  return found.data.find(live) ?? null;
}

/** Moves a running subscription to another plan (prorated). An overdue one has to be paid first. */
async function switchPlan(agent: Agent, sub: Stripe.Subscription, plan: Plan, priceId: string, origin: string): Promise<string> {
  const customerId = idOf(sub.customer);
  if (sub.status === "past_due") {
    return (customerId && (await billingPortalUrl(customerId, origin))) || "/dashboard/settings?billing=portal";
  }
  const item = sub.items.data[0];
  if (item.price.id !== priceId) {
    await stripe!.subscriptions.update(sub.id, {
      items: [{ id: item.id, price: priceId }],
      proration_behavior: "create_prorations",
      metadata: { ...sub.metadata, agentId: agent.id, planId: plan.id },
    });
  }
  const { prisma } = await import("./db");
  await prisma.agent.update({
    where: { id: agent.id },
    data: {
      plan: plan.name,
      creditsTotal: plan.weeklyCredits,
      billingStatus: "active",
      stripeCustomerId: customerId,
      stripeSubscriptionId: sub.id,
    },
  });
  await startOnboardingAfterPayment(agent.id);
  return hasAccess(agent) ? `/dashboard/settings?upgraded=${plan.id}` : "/onboarding";
}

const idOf = (x: string | { id: string } | null | undefined): string | null => (typeof x === "string" ? x : x?.id ?? null);

/**
 * Turns on what a Checkout session paid for. Called by the webhook and by the
 * success redirect, in either order, so doing it twice changes nothing. Asks
 * Stripe for the subscription as it is now: an old success link can't reopen an
 * account whose subscription has ended.
 */
export async function applyCheckout(s: Stripe.Checkout.Session): Promise<boolean> {
  if (!stripe) return false;
  const agentId = s.metadata?.agentId || s.client_reference_id;
  const plan = s.metadata?.planId ? planById(s.metadata.planId) : null;
  const subId = idOf(s.subscription);
  const paid = s.status === "complete" && (s.payment_status === "paid" || s.payment_status === "no_payment_required");
  if (!agentId || !plan || !subId || !paid) return false;
  const sub = await stripe.subscriptions.retrieve(subId);
  if (statusFrom(sub.status) !== "active") return false;

  const { prisma } = await import("./db");
  const agent = await prisma.agent.findUnique({ where: { id: agentId } });
  if (!agent) return false;
  if (agent.stripeSubscriptionId === subId) {
    // Already applied. They may have switched plans since, so follow the subscription, not the old checkout.
    await syncSubscription(subId);
  } else {
    await prisma.agent.update({
      where: { id: agentId },
      data: {
        plan: plan.name,
        creditsTotal: plan.weeklyCredits,
        creditsUsed: 0,
        billingStatus: "active",
        stripeCustomerId: idOf(s.customer),
        stripeSubscriptionId: subId,
      },
    });
  }
  await startOnboardingAfterPayment(agentId);
  return true;
}

/** Confirms a Checkout session from the success redirect belongs to this agent, and applies it if paid. */
export async function confirmCheckoutSession(agentId: string, sessionId: string): Promise<boolean> {
  if (!stripeEnabled || !stripe || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return false;
  try {
    const s = await stripe.checkout.sessions.retrieve(sessionId);
    if ((s.metadata?.agentId || s.client_reference_id) !== agentId) return false;
    return await applyCheckout(s);
  } catch (e) {
    console.error("[billing] could not confirm checkout session:", e);
    return false;
  }
}

/** Stripe's subscription status as ours. Null = nothing to change yet (first payment still open). */
function statusFrom(s: Stripe.Subscription.Status): BillingStatus | null {
  if (s === "active" || s === "trialing") return "active";
  if (s === "past_due") return "past_due";
  if (s === "incomplete") return null;
  return "canceled"; // canceled, unpaid, paused, incomplete_expired
}

const BILLING_NOTES: Record<BillingStatus, string> = {
  active: "Payment received. Everything is running again.",
  past_due: "Your last payment didn't go through. Update your card and I'll pick production back up.",
  canceled: "Your plan has ended. Everything you made is saved.",
  unpaid: "",
};

/**
 * Brings an agent in line with their subscription after a failed payment, a
 * recovery, a plan change or a cancellation. Events can arrive late or out of
 * order, so it reads the current subscription instead of trusting the event.
 * Only ever changes billing fields: content, plans and answers stay.
 */
export async function syncSubscription(subscriptionId: string): Promise<void> {
  if (!stripe) return;
  const { prisma } = await import("./db");
  // Only the subscription we know as theirs. A new one is attached by applyCheckout.
  const agent = await prisma.agent.findFirst({ where: { stripeSubscriptionId: subscriptionId } });
  if (!agent) return;
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const status = statusFrom(sub.status);
  if (!status) return;
  const priceId = sub.items.data[0]?.price.id;
  const plan = priceId ? PLANS.find((p) => priceIdFor(p.id) === priceId) : undefined;
  const planChanged = status === "active" && plan && plan.name !== agent.plan;
  if (status === agent.billingStatus && !planChanged) return;
  await prisma.agent.update({
    where: { id: agent.id },
    data: { billingStatus: status, ...(planChanged ? { plan: plan.name, creditsTotal: plan.weeklyCredits } : {}) },
  });
  if (status !== agent.billingStatus) {
    await prisma.activity.create({ data: { agentId: agent.id, kind: "info", text: BILLING_NOTES[status] } });
  }
}

/** Stripe's own page for updating a card, seeing invoices or cancelling. Null when it can't open. */
export async function billingPortalUrl(customerId: string, origin: string): Promise<string | null> {
  if (!stripe) return null;
  try {
    return (await stripe.billingPortal.sessions.create({ customer: customerId, return_url: `${origin}/dashboard/settings` })).url;
  } catch (e) {
    console.error("[billing] could not open the customer portal:", e);
    return null;
  }
}
