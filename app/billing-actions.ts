"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionAgentId } from "@/lib/auth";
import { stripe, stripeEnabled, priceIdFor, planById, activeSubscriptionFor } from "@/lib/billing";

// Start a plan upgrade. With Stripe configured → real Checkout, and the plan only
// changes when the webhook confirms payment. Without keys (local dev, previews) →
// mock: apply the plan immediately so the flow is testable.
export async function startCheckout(planId: string) {
  const agentId = await getSessionAgentId();
  if (!agentId) redirect("/login");
  const plan = planById(planId);
  if (!plan) return;

  // Real Stripe Checkout when configured AND a price id exists for the plan.
  // Build the session URL inside try/catch, but call redirect() OUTSIDE it —
  // redirect() throws NEXT_REDIRECT internally, which must not be swallowed.
  const priceId = priceIdFor(planId);
  if (stripeEnabled && stripe) {
    // Live billing: never hand out a plan without payment. A missing price id or a
    // Stripe error sends them back to Settings with a message instead.
    if (!priceId) {
      console.error(`[billing] no Stripe price id for plan "${planId}" (set STRIPE_PRICE_${planId.toUpperCase()})`);
      redirect("/dashboard/settings?billing=error");
    }
    let url: string | null = null;
    try {
      // Already subscribed: switch the existing subscription to the new price
      // (prorated) instead of opening a second Checkout and a second subscription.
      const current = await activeSubscriptionFor(agentId);
      if (current) {
        const item = current.items.data[0];
        if (item?.price.id !== priceId) {
          await stripe.subscriptions.update(current.id, {
            items: [{ id: item.id, price: priceId }],
            proration_behavior: "create_prorations",
            metadata: { ...current.metadata, agentId, planId },
          });
        }
        await prisma.agent.update({
          where: { id: agentId },
          data: { plan: plan.name, creditsTotal: plan.weeklyCredits },
        });
        url = `/dashboard/settings?upgraded=${planId}`;
      }
    } catch (e) {
      console.error("[billing] stripe plan switch failed:", e);
      url = "/dashboard/settings?billing=error";
    }
    if (url) {
      revalidatePath("/dashboard", "layout");
      redirect(url);
    }
    try {
      const origin = headers().get("origin") || "http://localhost:4200";
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${origin}/dashboard/settings?upgraded=${planId}`,
        cancel_url: `${origin}/dashboard/settings`,
        client_reference_id: agentId,
        metadata: { agentId, planId },
        subscription_data: { metadata: { agentId, planId } },
      });
      url = session.url;
    } catch (e) {
      console.error("[billing] stripe checkout failed:", e);
    }
    redirect(url || "/dashboard/settings?billing=error");
  }

  // Mock path (Stripe not configured)
  await prisma.agent.update({
    where: { id: agentId },
    data: { plan: plan.name, creditsTotal: plan.weeklyCredits, creditsUsed: 0 },
  });
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/settings?upgraded=${planId}`);
}
