import { openBillingPortal } from "@/app/billing-actions";

/** Shown on every dashboard page while a payment is overdue. */
export function PaymentNotice() {
  return (
    <div className="flex flex-col gap-3 bg-amber-50 px-6 py-3 text-sm text-amber-900 ring-1 ring-amber-200 sm:flex-row sm:items-center">
      <p className="flex-1">
        <span className="font-semibold">Your last payment didn&apos;t go through.</span> Your content is safe, but production is paused until it does.
      </p>
      <form action={openBillingPortal}>
        <button className="btn-dark !py-2 text-sm">Update your card</button>
      </form>
    </div>
  );
}
