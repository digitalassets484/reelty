import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { applyCheckout, stripe, stripeEnabled, syncSubscription } from "@/lib/billing";

export const runtime = "nodejs";

// Keeps each agent's plan and access in step with Stripe:
//   checkout.session.completed       paid: turn the plan on
//   customer.subscription.updated    payment failed or recovered, plan changed
//   customer.subscription.deleted    subscription ended
// Inert until STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET are set. If handling
// fails we answer 500, and Stripe sends the event again later.
export async function POST(req: Request) {
  if (!stripeEnabled || !stripe) {
    return NextResponse.json({ ok: true, skipped: "stripe not configured" });
  }

  const sig = req.headers.get("stripe-signature") || "";
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET || "");
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") await applyCheckout(event.data.object);
    else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      await syncSubscription(event.data.object.id);
    }
  } catch (e) {
    console.error("[billing] webhook failed:", event.type, e);
    return NextResponse.json({ error: "try again" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
