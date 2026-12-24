import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { logoutAction } from "@/app/actions";
import { startCheckout } from "@/app/billing-actions";
import { Logo } from "@/components/Logo";
import { hasAccess } from "@/lib/access";
import { audienceOf } from "@/lib/audience";
import { getCurrentAgent } from "@/lib/auth";
import { BRAND } from "@/lib/brand";
import { PLANS } from "@/lib/mock-data";
import { owesSetupFee } from "@/lib/billing";
import { planDef, SETUP_FEE } from "@/lib/plans";

export const metadata = { title: `Choose your plan · ${BRAND.name}` };

// Where new accounts pick a plan and pay, and where clients come back after
// their plan ended. The dashboard opens once they've paid.
export default async function ChoosePlanPage({ searchParams }: { searchParams: { billing?: string } }) {
  const agent = await getCurrentAgent();
  if (!agent) redirect("/login");
  if (hasAccess(agent)) redirect("/dashboard");
  const ended = agent.billingStatus === "canceled";
  const audience = audienceOf(agent);
  const fee = owesSetupFee(agent) ? SETUP_FEE : 0;

  return (
    <main className="min-h-screen bg-ink/[0.02]">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between">
          <Logo />
          <form action={logoutAction}>
            <button className="text-sm font-semibold text-ink/50 hover:text-ink">Log out</button>
          </form>
        </div>

        <h1 className="mt-10 text-3xl font-extrabold tracking-tight text-ink">{ended ? "Welcome back." : "Pick your plan."}</h1>
        <p className="mt-2 max-w-2xl text-ink/60">
          {ended
            ? "Your plan ended, and everything you made is still saved. Pick a plan to carry on where you left off."
            : "Billed monthly, plus a one-time setup fee. Right after checkout, a few questions so your content sounds like you."}
        </p>
        {searchParams.billing === "error" && (
          <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            We couldn&apos;t open checkout, and you haven&apos;t been charged. Please try again in a minute, or contact us.
          </p>
        )}
        {searchParams.billing === "checking" && (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            We&apos;re still confirming your payment. If you just paid, give it a minute and{" "}
            <a href="/dashboard" className="font-semibold underline">check again</a> before paying twice.
          </p>
        )}

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {PLANS.map((p) => {
            const def = planDef(p.name, audience);
            const perks = [`${def.mandatory.length} posts every week, made for you`, ...def.perks];
            return (
              <div key={p.id} className={`card flex flex-col p-6 ${p.featured ? "ring-2 ring-brand" : ""}`}>
                <h2 className="text-lg font-bold text-ink">{p.name}</h2>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-4xl font-extrabold text-ink">${p.price}</span>
                  <span className="pb-1 text-sm text-ink/50">/month</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-brand">{p.weeklyCredits} credits every week</div>
                {fee > 0 && (
                  <p className="mt-3 text-xs text-ink/60">
                    ${p.price + fee} today: first month plus a one-time ${fee} setup fee. Then ${p.price} a month.
                  </p>
                )}
                <ul className="mb-6 mt-5 space-y-2.5">
                  {perks.map((x) => (
                    <li key={x} className="flex items-start gap-2 text-sm text-ink/70">
                      <Check size={16} className="mt-0.5 shrink-0 text-accent-dark" /> {x}
                    </li>
                  ))}
                </ul>
                <form action={startCheckout.bind(null, p.id)} className="mt-auto">
                  <button className={`w-full ${p.featured ? "btn-primary" : "btn-dark"}`}>Choose {p.name}</button>
                </form>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
