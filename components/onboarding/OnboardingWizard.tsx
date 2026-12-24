"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { saveOnboardingAnswers, submitOnboarding } from "@/app/onboarding-actions";
import { STEPS, fieldsFor, answerText, matchFocusToRole, stepText, type Answers, type Field } from "@/lib/onboarding";
import { audienceForRole } from "@/lib/audience";
import { BRAND } from "@/lib/brand";
import { ArrowLeft, ArrowRight, Check, Eye } from "lucide-react";

type Props = {
  agentId: string;
  plan: string;
  firstName: string;
  initial: Answers;
  defaults: { displayName: string; brokerage: string };
  timezones: string[];
  preview: boolean;
  editing: boolean;
};

function tzLabel(z: string) {
  return z.split("/")[1]?.replaceAll("_", " ") ?? z;
}

export function OnboardingWizard(props: Props) {
  const { plan, firstName, timezones, preview, editing } = props;
  const router = useRouter();
  const steps = STEPS;
  const [i, setI] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [serverMsg, setServerMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [answers, setAnswers] = useState<Answers>(() => {
    const a: Answers = { ...props.initial };
    if (!a.displayName && props.defaults.displayName) a.displayName = props.defaults.displayName;
    if (!a.brokerage && props.defaults.brokerage) a.brokerage = props.defaults.brokerage;
    if (!a.country) a.country = "Canada";
    return a;
  });

  useEffect(() => {
    // Default the time zone to the browser's when it's one we support.
    if (!answers.timezone) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (timezones.includes(tz)) setAnswers((a) => ({ ...a, timezone: tz }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLast = i === steps.length - 1;
  // The questions change as soon as they say what they do.
  const audience = audienceForRole(answers.role);
  const step = stepText(steps[i], audience);
  const fields = useMemo(() => fieldsFor(STEPS[i], plan, audience), [i, plan, audience]);

  function set(key: string, v: string | string[]) {
    setAnswers((a) => (key === "role" ? matchFocusToRole({ ...a, role: v }) : { ...a, [key]: v }));
    setErrors((e) => e.filter((k) => k !== key));
  }

  function stepAnswers(): Answers {
    const out: Answers = {};
    for (const f of fields) if (answers[f.key] !== undefined) out[f.key] = answers[f.key];
    return out;
  }

  function next() {
    const missing = fields.filter((f) => f.required && !answerText(answers[f.key])).map((f) => f.key);
    setErrors(missing);
    if (missing.length) return;
    setServerMsg(null);
    start(async () => {
      if (!preview) {
        const r = await saveOnboardingAnswers(stepAnswers());
        if (!r.ok) {
          setServerMsg(r.error ?? "Couldn't save. Please try again.");
          return;
        }
      }
      setI((n) => Math.min(n + 1, steps.length - 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  function submit() {
    const missing = fields.filter((f) => f.required && !answerText(answers[f.key])).map((f) => f.key);
    setErrors(missing);
    if (missing.length) return;
    setServerMsg(null);
    start(async () => {
      if (preview) {
        router.push(`/onboarding?preview=1&plan=${plan}&stage=setup${audience === "broker" ? "&role=broker" : ""}`);
        return;
      }
      const r = await submitOnboarding(answers);
      if (!r.ok) {
        setServerMsg(r.missing?.length ? `Still needed: ${r.missing.join(", ")}.` : r.error ?? "Couldn't submit. Please try again.");
        return;
      }
      router.push("/onboarding");
      router.refresh();
    });
  }

  return (
    <Shell preview={preview} plan={plan}>
      {i === 0 && !editing && (
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Welcome to {BRAND.name}, {firstName}.</h1>
          <p className="mt-2 text-ink/60">
            A few questions so every video and post sounds like you and speaks to your clients. About 5 minutes. Your answers save as you go,
            so you can come back any time. After you submit, you&apos;ll upload your photo and videos.
          </p>
        </div>
      )}
      {editing && i === 0 && (
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Edit your answers</h1>
          <Link href="/onboarding" className="text-sm font-semibold text-brand">Back</Link>
        </div>
      )}

      {/* Progress */}
      <ol className="mb-6 flex gap-1.5" aria-label="Progress">
        {steps.map((s, n) => (
          <li key={s.key} className="flex-1">
            <button
              type="button"
              disabled={n > i}
              onClick={() => setI(n)}
              className={`h-1.5 w-full rounded-full transition ${n <= i ? "bg-brand" : "bg-ink/10"}`}
              aria-label={`Step ${n + 1}: ${s.title}`}
            />
          </li>
        ))}
      </ol>

      <section className="card p-5 sm:p-7">
        <div className="text-xs font-bold uppercase tracking-wider text-brand">Step {i + 1} of {steps.length}</div>
        <h2 className="mt-1 text-xl font-bold text-ink">{step.title}</h2>
        <p className="mt-1 text-sm text-ink/55">{step.intro}</p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {fields.map((f) => (
            <FieldInput key={f.key} f={f} value={answers[f.key]} onChange={(v) => set(f.key, v)} error={errors.includes(f.key)} timezones={timezones} />
          ))}
        </div>

        {errors.length > 0 && <p className="mt-5 text-sm font-medium text-red-600">Please fill in the highlighted questions.</p>}
        {serverMsg && <p className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">{serverMsg}</p>}

        <div className="mt-7 flex items-center justify-between border-t border-ink/5 pt-5">
          <button type="button" onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0 || pending} className="btn-ghost !py-2 text-sm disabled:opacity-40">
            <ArrowLeft size={15} /> Back
          </button>
          {isLast ? (
            <button type="button" onClick={submit} disabled={pending} className="btn-primary !py-2.5 text-sm disabled:opacity-60">
              {pending ? "Sending…" : editing ? "Save changes" : "Submit"} <Check size={15} />
            </button>
          ) : (
            <button type="button" onClick={next} disabled={pending} className="btn-primary !py-2.5 text-sm disabled:opacity-60">
              {pending ? "Saving…" : "Next"} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </section>
    </Shell>
  );
}

function Shell({ children, preview, plan }: { children: React.ReactNode; preview: boolean; plan: string }) {
  return (
    <main className="min-h-screen bg-ink/[0.02]">
      {preview && (
        <div className="flex flex-wrap items-center justify-center gap-3 bg-ink px-4 py-2 text-xs text-white">
          <Eye size={14} /> Preview as a {plan} client. Nothing is saved.
          {["Starter", "Growth", "Pro"].map((p) => (
            <Link key={p} href={`/onboarding?preview=1&plan=${p}`} className={`rounded-full px-2 py-0.5 ${p === plan ? "bg-white text-ink" : "bg-white/10"}`}>
              {p}
            </Link>
          ))}
        </div>
      )}
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <Logo />
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}

function FieldInput({
  f,
  value,
  onChange,
  error,
  timezones,
}: {
  f: Field;
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
  error: boolean;
  timezones: string[];
}) {
  const wide = f.type === "textarea" || f.type === "multi";
  const ring = error ? "!ring-2 !ring-red-400" : "";
  const id = `q-${f.key}`;
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={id}>
        {f.label} {f.required && <span className="text-red-500">*</span>}
      </label>
      {f.type === "text" && (
        <input id={id} className={`input ${ring}`} value={(value as string) ?? ""} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {f.type === "textarea" && (
        <textarea id={id} rows={3} className={`input ${ring}`} value={(value as string) ?? ""} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {f.type === "select" && (
        <select id={id} className={`input ${ring}`} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose…</option>
          {(f.key === "timezone" ? timezones : f.options!).map((o) => (
            <option key={o} value={o}>{f.key === "timezone" ? tzLabel(o) : o}</option>
          ))}
        </select>
      )}
      {f.type === "multi" && (
        <div className={`flex flex-wrap gap-2 rounded-xl p-1 ${ring}`} role="group" aria-labelledby={id}>
          {f.options!.map((o) => {
            const arr = Array.isArray(value) ? value : [];
            const on = arr.includes(o);
            const max = f.key === "tone" ? 3 : Infinity;
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? arr.filter((x) => x !== o) : arr.length >= max ? arr : [...arr, o])}
                className={`chip !px-3 !py-1.5 text-sm transition ${on ? "bg-brand text-white" : "bg-white text-ink/70 ring-1 ring-ink/10 hover:ring-brand/40"}`}
              >
                {on && <Check size={13} />} {o}
              </button>
            );
          })}
        </div>
      )}
      {f.type === "color" && (
        <div className="flex items-center gap-3">
          <input
            id={id}
            type="color"
            value={typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#2F6BFF"}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="h-10 w-14 cursor-pointer rounded-lg border-0 bg-transparent p-0"
          />
          <span className="text-sm text-ink/55">{typeof value === "string" && value ? value : "Not set (we'll take it from your logo)"}</span>
        </div>
      )}
      {f.hint && <p className="mt-1.5 text-xs text-ink/45">{f.hint}</p>}
    </div>
  );
}
