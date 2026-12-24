import Link from "next/link";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/app/actions";
import { UploadSlots, type FileState } from "@/components/onboarding/UploadSlots";
import type { Audience } from "@/lib/audience";
import { CheckCircle2, Circle, Eye, Loader2 } from "lucide-react";

// What a client sees after submitting the questionnaire: their uploads (each
// saved as soon as it's uploaded), and where their setup is at, until their
// dashboard opens (we plan their first week and set up their posting account).
export function SetupWaiting(props: {
  agentId: string;
  firstName: string;
  plan: string;
  audience?: Audience;
  files: FileState;
  storageEnabled: boolean;
  preview?: boolean;
}) {
  const { firstName, plan, files, preview = false } = props;
  const steps = [
    { state: "done", title: "Your answers", detail: "Got them. Thank you." },
    { state: "now", title: "Planning your first week", detail: "We're turning your answers into your first week of scripts and designs." },
    { state: "now", title: "Setting up your posting and leads account", detail: "This is where your posts are scheduled and your leads come in." },
    { state: "next", title: "Your dashboard opens", detail: "First thing there: connect your socials, and you're good to go." },
  ] as const;

  return (
    <main className="min-h-screen bg-ink/[0.02]">
      {preview && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-ink px-4 py-2 text-xs text-white">
          <Eye size={14} /> Preview as a {plan} client, after they submit. Nothing is saved.
          <Link href={`/onboarding?preview=1&plan=${plan}`} className="rounded-full bg-white/10 px-2 py-0.5">Back to the questions</Link>
        </div>
      )}
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between">
          <Logo />
          {!preview && (
            <form action={logoutAction}>
              <button className="text-sm font-semibold text-ink/50 hover:text-ink">Log out</button>
            </form>
          )}
        </div>

        <h1 className="mt-10 text-3xl font-extrabold tracking-tight text-ink">You&apos;re in, {firstName}.</h1>
        <p className="mt-2 text-ink/60">
          We&apos;re getting your {plan} account ready. While we do, add your photo, logo and videos below. Each file saves as soon as it
          uploads, so you can do some now and come back for the rest.
        </p>

        <section id="files" className="card mt-8 scroll-mt-6 p-5 sm:p-7">
          <h2 className="text-xl font-bold text-ink">Your face and brand</h2>
          <p className="mt-1 text-sm text-ink/55">This is what makes the content yours.</p>
          <div className="mt-5">
            <UploadSlots agentId={props.agentId} plan={plan} audience={props.audience} files={files} storageEnabled={props.storageEnabled} preview={preview} />
          </div>
        </section>

        <ol className="card mt-6 space-y-5 p-5 sm:p-7">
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

        {!preview && (
          <p className="mt-6 text-center text-sm text-ink/50">
            Want to change an answer?{" "}
            <Link href="/onboarding?edit=1" className="font-semibold text-brand">
              Edit my answers
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
