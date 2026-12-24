"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Topbar } from "@/components/dashboard/Topbar";
import { useDashboard } from "@/components/DashboardProvider";
import { PLANS, platformLabel } from "@/lib/mock-data";
import { SETUP_FEE } from "@/lib/plans";
import { openBillingPortal, startCheckout } from "@/app/billing-actions";
import { updateProfile, toggleSocial, setApprove as persistApprove } from "@/app/settings-actions";
import { FileUpload } from "@/components/dashboard/FileUpload";
import { setAiReplies, updateAssistantSettings } from "@/app/assistant-actions";
import { TIMEZONES } from "@/lib/zone";
import { CheckCircle2, Clock, Plus } from "lucide-react";

export default function SettingsPage() {
  const { agent, socials, storageEnabled, plan: va } = useDashboard();
  const [approve, setApprove] = useState(agent.approveBeforePosting);
  const [aiReplies, setAi] = useState(agent.aiRepliesOptIn);
  const broker = agent.audience === "broker";
  const plan = PLANS.find((p) => p.name === agent.plan) ?? PLANS[1];
  const billing = useSearchParams().get("billing");
  const billingError = billing === "error";

  return (
    <>
      <Topbar title="Settings" subtitle="Your brand, avatar, socials and plan." />
      <div className="mx-auto w-full max-w-3xl space-y-6 p-6">
        {/* Brand kit */}
        <form action={updateProfile} className="card p-7">
          <h2 className="font-bold text-ink">Brand kit</h2>
          <p className="mt-1 text-sm text-ink/55">Used on every video and picture post.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label">Name</label>
              <input name="name" className="input" defaultValue={agent.name} />
            </div>
            <div>
              <label className="label">Brokerage</label>
              <input name="brokerage" className="input" defaultValue={agent.brokerage} placeholder="e.g. lpt realty" />
            </div>
            <div>
              <label className="label">{broker ? "Focus" : "Niche"}</label>
              <input name="niche" className="input" defaultValue={agent.niche} placeholder={broker ? "Renewals, first-time buyers, self-employed…" : "New builds, luxury, resale, investor…"} />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-6">
            <div>
              <label className="label">Primary</label>
              <div className="flex items-center gap-2">
                <span className="h-9 w-9 rounded-lg ring-1 ring-ink/10" style={{ background: agent.brand.primary }} />
                <span className="text-sm text-ink/60">{agent.brand.primary}</span>
              </div>
            </div>
            <div>
              <label className="label">Secondary</label>
              <div className="flex items-center gap-2">
                <span className="h-9 w-9 rounded-lg ring-1 ring-ink/10" style={{ background: agent.brand.secondary }} />
                <span className="text-sm text-ink/60">{agent.brand.secondary}</span>
              </div>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-4">
            {agent.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={agent.logoUrl} alt="Your logo" className="h-14 w-14 rounded-lg object-contain ring-1 ring-ink/10" />
            ) : (
              <span className="grid h-14 w-14 place-items-center rounded-lg bg-ink/[0.04] text-xs text-ink/40 ring-1 ring-ink/10">Logo</span>
            )}
            <FileUpload
              kind="logo"
              agentId={agent.id}
              storageEnabled={storageEnabled}
              buttonLabel={agent.logoUrl ? "Replace logo" : "Upload logo"}
            />
          </div>
          <p className="mt-4 text-xs text-ink/45">Colors are auto-extracted from your uploaded logo. PNG, JPG, WebP or SVG.</p>
          <div className="mt-5 flex items-center gap-4">
            {agent.headshotUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={agent.headshotUrl} alt="Your headshot" className="h-14 w-14 rounded-full object-cover ring-1 ring-ink/10" />
            ) : (
              <span className="grid h-14 w-14 place-items-center rounded-full bg-ink/[0.04] text-xs text-ink/40 ring-1 ring-ink/10">Photo</span>
            )}
            <FileUpload
              kind="headshot"
              agentId={agent.id}
              storageEnabled={storageEnabled}
              buttonLabel={agent.headshotUrl ? "Replace headshot" : "Upload headshot"}
            />
          </div>
          <p className="mt-2 text-xs text-ink/45">Your face goes on every picture post. A clear, well-lit photo works best.</p>
          <button type="submit" className="btn-primary mt-5 !py-2.5 text-sm">Save brand kit</button>
        </form>

        {/* Assistant */}
        <form action={updateAssistantSettings} className="card p-7">
          <h2 className="font-bold text-ink">Your assistant</h2>
          <p className="mt-1 text-sm text-ink/55">
            Your city drives local updates and breaking news; your country picks the holidays{broker ? " and the mortgage wording" : ""}. Deadlines (Sunday 9pm) use your time zone.
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="role">I am a</label>
              <select id="role" name="role" className="input" defaultValue={agent.audience}>
                <option value="realtor">Realtor</option>
                <option value="broker">Mortgage broker</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="city">City</label>
              <input id="city" name="city" className="input" defaultValue={agent.city} placeholder="Calgary" />
            </div>
            <div>
              <label className="label" htmlFor="country">Country</label>
              <select id="country" name="country" className="input" defaultValue={agent.country}>
                <option value="CA">Canada</option>
                <option value="US">United States</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="timezone">Time zone</label>
              <select id="timezone" name="timezone" className="input" defaultValue={agent.timezone}>
                {TIMEZONES.map((z) => (
                  <option key={z} value={z}>
                    {z.split("/")[1].replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {broker && (
            <div id="licence" className="mt-5 grid scroll-mt-6 gap-5 border-t border-ink/5 pt-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="licensedName">Name on your licence</label>
                <input id="licensedName" name="licensedName" className="input" defaultValue={agent.licensedName} placeholder="First and last name" />
              </div>
              <div>
                <label className="label" htmlFor="licenceNo">Licence or NMLS numbers</label>
                <input id="licenceNo" name="licence" className="input" defaultValue={agent.licence} placeholder="Your number, and your brokerage's number" />
              </div>
              <p className="text-xs text-ink/45 sm:col-span-2">These go on every post with your brokerage name, written the way you type them here.</p>
            </div>
          )}
          <button type="submit" className="btn-primary mt-5 !py-2.5 text-sm">Save</button>

          {va.aiReplies && (
            <div className="mt-6 flex items-center justify-between border-t border-ink/5 pt-5">
              <div>
                <div className="text-sm font-semibold text-ink">AI replies to DMs and comments</div>
                <div className="text-xs text-ink/45">Pro. I answer questions in your voice and hand you the warm leads.</div>
              </div>
              <button
                type="button"
                aria-label="AI replies"
                onClick={async () => {
                  const v = !aiReplies;
                  setAi(v);
                  const r = await setAiReplies(v);
                  if (!r.ok) setAi(!v);
                }}
                className={`relative h-7 w-12 rounded-full transition ${aiReplies ? "bg-brand" : "bg-ink/20"}`}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${aiReplies ? "left-6" : "left-1"}`} />
              </button>
            </div>
          )}
        </form>

        {/* Digital twin */}
        <section className="card p-7">
          <h2 className="font-bold text-ink">Digital twin</h2>
          <p className="mt-1 text-sm text-ink/55">
            Upload a short clip of you talking to the camera (about 15 seconds or more, good light, quiet room). We use it to build the
            avatar that presents your videos. MP4, MOV or WebM, up to 500 MB.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-ink/[0.03] p-4 ring-1 ring-ink/5">
            <div className="flex items-center gap-3">
              {agent.twinStatus === "ready" ? (
                <CheckCircle2 className="text-emerald-500" size={22} />
              ) : (
                <Clock className="text-ink/40" size={22} />
              )}
              <div>
                <div className="text-sm font-semibold capitalize text-ink">{agent.twinStatus}</div>
                <div className="text-xs text-ink/45">
                  {agent.twinStatus === "ready"
                    ? "Used for all avatar videos."
                    : agent.twinStatus === "training"
                      ? "We have your clip and are building your avatar."
                      : "Upload a clip to get started."}
                </div>
              </div>
            </div>
            <FileUpload
              kind="twin-clip"
              agentId={agent.id}
              storageEnabled={storageEnabled}
              buttonLabel={agent.twinStatus === "none" ? "Upload clip" : "Upload a new clip"}
            />
          </div>
        </section>

        {/* Socials */}
        <section id="socials" className="card scroll-mt-6 p-7">
          <h2 className="font-bold text-ink">Connected socials</h2>
          <p className="mt-1 text-sm text-ink/55">Managed in your GHL sub-account. Posts route here automatically.</p>
          <div className="mt-5 space-y-2.5">
            {socials.length === 0 && <p className="text-sm text-ink/45">No socials connected yet.</p>}
            {socials.map((s) => (
              <div key={s.platform} className="flex items-center justify-between rounded-xl bg-ink/[0.02] p-3 ring-1 ring-ink/5">
                <div>
                  <div className="text-sm font-semibold text-ink">{platformLabel(s.platform)}</div>
                  <div className="text-xs text-ink/45">{s.handle}</div>
                </div>
                <form action={toggleSocial.bind(null, s.platform)}>
                  {s.connected ? (
                    <button className="chip bg-emerald-100 text-emerald-700">Connected</button>
                  ) : (
                    <button className="chip bg-brand/10 text-brand"><Plus size={13} /> Connect</button>
                  )}
                </form>
              </div>
            ))}
          </div>
        </section>

        {/* Posting */}
        <section className="card p-7">
          <h2 className="font-bold text-ink">Posting</h2>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-ink">Approve before posting</div>
              <div className="text-xs text-ink/45">Recommended for compliance. Review each post before it goes live.</div>
            </div>
            <button
              onClick={() => {
                const v = !approve;
                setApprove(v);
                persistApprove(v);
              }}
              className={`relative h-7 w-12 rounded-full transition ${approve ? "bg-brand" : "bg-ink/20"}`}
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${approve ? "left-6" : "left-1"}`} />
            </button>
          </div>
        </section>

        {/* Plan & billing */}
        <section className="card p-7">
          <h2 className="font-bold text-ink">Plan &amp; billing</h2>
          <p className="mt-1 text-sm text-ink/55">You&apos;re on the {plan.name} plan.</p>
          {billingError && (
            <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              We couldn&apos;t open checkout, so your plan hasn&apos;t changed. Please try again in a minute, or contact us.
            </p>
          )}
          {billing === "portal" && (
            <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              We couldn&apos;t open your billing page. Please try again in a minute, or contact us.
            </p>
          )}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {PLANS.map((p) => {
              const current = p.name === agent.plan;
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl p-4 ring-1 ${current ? "bg-ink text-white ring-ink" : "bg-ink/[0.02] text-ink ring-ink/10"}`}
                >
                  <div className="font-bold">{p.name}</div>
                  <div className={`text-sm ${current ? "text-white/60" : "text-ink/50"}`}>
                    ${p.price}/mo · {p.weeklyCredits} credits a week
                  </div>
                  {current ? (
                    <div className="mt-3 chip bg-white/15 text-white">Current</div>
                  ) : (
                    <form action={startCheckout.bind(null, p.id)} className="mt-3">
                      <button className="btn-primary w-full !py-2 text-sm">
                        {p.price > plan.price ? "Upgrade" : "Switch"}
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
          {agent.canManageBilling && (
            <form action={openBillingPortal} className="mt-4 flex flex-wrap items-center gap-3">
              <button className="btn-ghost !py-2 text-sm">Card, invoices or cancel</button>
              <span className="text-xs text-ink/45">Cancel any time. Everything you made stays saved.</span>
            </form>
          )}
          {!agent.canManageBilling && (
            <p className="mt-3 text-xs text-ink/45">Plus a one-time ${SETUP_FEE} setup fee on your first payment.</p>
          )}
        </section>
      </div>
    </>
  );
}
