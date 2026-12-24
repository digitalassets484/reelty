import { redirect } from "next/navigation";
import { getCurrentAgent } from "@/lib/auth";
import { confirmCheckoutSession } from "@/lib/billing";
import { parseAnswers } from "@/lib/onboarding";
import { hasAccess } from "@/lib/access";
import { audienceOf } from "@/lib/audience";
import { TIMEZONES } from "@/lib/zone";
import { prisma } from "@/lib/db";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import type { FileState } from "@/components/onboarding/UploadSlots";
import { SetupWaiting } from "@/components/onboarding/SetupWaiting";

export const dynamic = "force-dynamic";
// Submitting writes the first week's plan with AI; give it room.
export const maxDuration = 60;

type Search = { session_id?: string; edit?: string; preview?: string; plan?: string; upgraded?: string; stage?: string; role?: string };

export default async function OnboardingPage({ searchParams }: { searchParams: Search }) {
  let agent = await getCurrentAgent();
  if (!agent) redirect("/login?next=/onboarding");

  // Back from Stripe: confirm the payment here so the client never waits on the webhook.
  if (searchParams.session_id && (!hasAccess(agent) || (agent.onboardingStage === "live" && !agent.onboardingSubmittedAt))) {
    if (await confirmCheckoutSession(agent.id, searchParams.session_id)) {
      agent = (await prisma.agent.findUnique({ where: { id: agent.id } }))!;
    }
  }

  if (!hasAccess(agent)) redirect(searchParams.session_id ? "/choose-plan?billing=checking" : "/choose-plan");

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

  const storageEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  if (preview && searchParams.stage === "setup") {
    const none: FileState = { headshot: null, logo: null, "twin-clip": null, "consent-clip": null, "voice-sample": null };
    return <SetupWaiting agentId={agent.id} firstName={firstName} plan={plan} audience={searchParams.role === "broker" ? "broker" : "realtor"} files={none} storageEnabled={storageEnabled} preview />;
  }
  if (!preview && agent.onboardingStage === "setup" && searchParams.edit !== "1") {
    return <SetupWaiting agentId={agent.id} firstName={firstName} plan={plan} audience={audienceOf(agent)} files={files} storageEnabled={storageEnabled} />;
  }

  return (
    <OnboardingWizard
      agentId={agent.id}
      plan={plan}
      firstName={firstName}
      initial={preview ? {} : parseAnswers(agent.onboarding)}
      defaults={{ displayName: firstName, brokerage: agent.brokerage }}
      timezones={[...TIMEZONES]}
      preview={preview}
      editing={agent.onboardingStage === "setup"}
    />
  );
}
