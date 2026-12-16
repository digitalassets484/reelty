import { redirect } from "next/navigation";
import { getCurrentAgent } from "@/lib/auth";
import { confirmCheckoutSession } from "@/lib/billing";
import { parseAnswers, slotsFor } from "@/lib/onboarding";
import { TIMEZONES } from "@/lib/zone";
import { prisma } from "@/lib/db";
import { OnboardingWizard, type FileState } from "@/components/onboarding/OnboardingWizard";
import { SetupWaiting } from "@/components/onboarding/SetupWaiting";

export const dynamic = "force-dynamic";
// Submitting writes the first week's plan with AI; give it room.
export const maxDuration = 60;

type Search = { session_id?: string; edit?: string; preview?: string; plan?: string; upgraded?: string };

export default async function OnboardingPage({ searchParams }: { searchParams: Search }) {
  let agent = await getCurrentAgent();
  if (!agent) redirect("/login?next=/onboarding");

  // Back from Stripe: confirm the payment here so the client never waits on the webhook.
  if (searchParams.session_id && agent.onboardingStage === "live" && !agent.onboardingSubmittedAt) {
    if (await confirmCheckoutSession(agent.id, searchParams.session_id)) {
      agent = (await prisma.agent.findUnique({ where: { id: agent.id } }))!;
    }
  }

  // The owner can preview the questionnaire as a client sees it (nothing is saved).
  const preview = agent.isOwner && searchParams.preview === "1";
  if (!preview && agent.onboardingStage === "live") {
    redirect(searchParams.upgraded ? `/dashboard/settings?upgraded=${encodeURIComponent(searchParams.upgraded)}` : "/dashboard");
  }

  const plan = preview && ["Starter", "Growth", "Pro"].includes(searchParams.plan ?? "") ? searchParams.plan! : agent.plan;
  const files: FileState = {
    headshot: agent.headshotUrl,
    logo: agent.logoUrl,
    "twin-clip": agent.twinClipUrl,
    "consent-clip": agent.consentClipUrl,
    "voice-sample": agent.voiceSampleUrl,
  };
  const firstName = agent.name.split(" ")[0] || "there";

  if (!preview && agent.onboardingStage === "setup" && searchParams.edit !== "1") {
    const stillNeeded = slotsFor(plan)
      .filter((s) => !files[s.kind])
      .map((s) => s.title);
    return <SetupWaiting firstName={firstName} plan={plan} stillNeeded={stillNeeded} />;
  }

  return (
    <OnboardingWizard
      agentId={agent.id}
      plan={plan}
      firstName={firstName}
      initial={preview ? {} : parseAnswers(agent.onboarding)}
      defaults={{ displayName: firstName, brokerage: agent.brokerage }}
      timezones={[...TIMEZONES]}
      files={preview ? { headshot: null, logo: null, "twin-clip": null, "consent-clip": null, "voice-sample": null } : files}
      storageEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      preview={preview}
      editing={agent.onboardingStage === "setup"}
    />
  );
}
