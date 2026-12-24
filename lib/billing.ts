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
 * The agent's live subscription, if any. Checkout stamps agentId into the
 * subscription's metadata (and the webhook re-stamps it), so we can find it
 * without storing Stripe ids in our database.
 */
export async function activeSubscriptionFor(agentId: string): Promise<Stripe.Subscription | null> {
  if (!stripe) return null;
  const safe = agentId.replace(/[^a-zA-Z0-9_-]/g, "");
  // Stripe search can't mix AND with OR, so search on metadata only and filter here.
  const res = await stripe.subscriptions.search({ query: `metadata['agentId']:'${safe}'`, limit: 10 });
  return res.data.find((s) => ["active", "trialing", "past_due"].includes(s.status)) ?? null;
}
