"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSessionAgentId } from "@/lib/auth";
import { checkoutTarget } from "@/lib/billing";

// Start a plan purchase or change. With Stripe configured → real Checkout, and the
// plan only changes once payment is confirmed.
// Without keys → mock: apply the plan immediately so the flow is testable.
// New paying clients land on the onboarding questionnaire either way.
export async function startCheckout(planId: string) {
  const agentId = await getSessionAgentId();
  if (!agentId) redirect("/login");
  const origin = headers().get("origin") || "http://localhost:4200";
  // redirect() throws NEXT_REDIRECT internally, so call it outside any try/catch.
  const target = await checkoutTarget(agentId, planId, origin);
  if (!target) return;
  revalidatePath("/dashboard", "layout");
  redirect(target === "/onboarding" ? `/onboarding?upgraded=${planId}` : target);
}
