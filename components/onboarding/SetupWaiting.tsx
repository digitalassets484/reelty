import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/app/actions";
import { CheckCircle2, Circle, Loader2 } from "lucide-react";

// What a client sees between submitting the questionnaire and their dashboard
// opening (we plan their first week and set up their posting account).
export function SetupWaiting({ firstName, plan, stillNeeded }: { firstName: string; plan: string; stillNeeded: string[] }) {
  const steps = [
    { state: "done", title: "Your answers and files", detail: "Got them. Thank you." },
    { state: "now", title: "Planning your first week", detail: "We're turning your answers into your first week of scripts and designs." },
    { state: "now", title: "Setting up your posting and leads account", detail: "This is where your posts are scheduled and your leads come in." },
    { state: "next", title: "Your dashboard opens", detail: "First thing there: connect your socials, and you're good to go." },
  ] as const;

  return (
    <main className="min-h-screen bg-ink/[0.02]">
      <div className="mx-auto max-w-2xl px-6 py-10">
        <div className="flex items-center justify-between">
          <Logo />
          <form action={logoutAction}>
            <button className="text-sm font-semibold text-ink/50 hover:text-ink">Log out</button>
          </form>
        </div>

        <h1 className="mt-10 text-3xl font-extrabold tracking-tight text-ink">You&apos;re in, {firstName}.</h1>
        <p className="mt-2 text-ink/60">
          We&apos;re getting your {plan} account ready. There&apos;s nothing you need to do right now. We&apos;ll let you know as soon as your
          dashboard is open.
        </p>

        <ol className="card mt-8 space-y-5 p-7">
          {steps.map((s) => (
            <li key={s.title} className="flex gap-3">
              {s.state === "done" ? (
                <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-emerald-500" />
              ) : s.state === "now" ? (
                <Loader2 size={22} className="mt-0.5 shrink-0 animate-spin text-brand" />
              ) : (
                <Circle size={22} className="mt-0.5 shrink-0 text-ink/25" />
              )}
              <div>
                <div className="font-semibold text-ink">{s.title}</div>
                <div className="text-sm text-ink/55">{s.detail}</div>
              </div>
            </li>
          ))}
        </ol>

        {stillNeeded.length > 0 && (
          <div className="card mt-6 border-l-4 border-amber-400 p-6">
            <div className="font-semibold text-ink">Still to send</div>
            <p className="mt-1 text-sm text-ink/60">
              {stillNeeded.join(", ")}. We can start without {stillNeeded.length > 1 ? "them" : "it"}, but the content that needs{" "}
              {stillNeeded.length > 1 ? "them" : "it"} starts once {stillNeeded.length > 1 ? "they're" : "it's"} in.
            </p>
            <Link href="/onboarding?edit=1#files" className="btn-primary mt-4 !py-2 text-sm">
              Upload now
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-ink/50">
          Want to change an answer?{" "}
          <Link href="/onboarding?edit=1" className="font-semibold text-brand">
            Edit my answers
          </Link>
        </p>
      </div>
    </main>
  );
}
