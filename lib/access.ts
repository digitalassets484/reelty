// Who can use the app, from their billing status (Agent.billingStatus):
//   active    paid, or an account from before billing: everything works
//   past_due  a payment failed and Stripe is retrying: they can sign in and see
//             everything, but we don't produce until it's paid
//   unpaid    signed up and never paid: they pick a plan first
//   canceled  the subscription ended: same screen. Nothing they made is deleted.
// The owner always has access.

export type BillingStatus = "active" | "past_due" | "unpaid" | "canceled";

type Who = { isOwner: boolean; billingStatus: string };

export function hasAccess(a: Who): boolean {
  return a.isOwner || a.billingStatus === "active" || a.billingStatus === "past_due";
}

/** Do we write plans and produce content for them right now? */
export function canProduce(a: Who): boolean {
  return a.isOwner || a.billingStatus === "active";
}
