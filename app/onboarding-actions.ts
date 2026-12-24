"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentAgent } from "@/lib/auth";
import { cleanAnswers, matchFocusToRole, missingRequired, parseAnswers, SOCIAL_FIELDS, type Answers } from "@/lib/onboarding";
import { TIMEZONES } from "@/lib/zone";
import { ensureWeekPlan, logActivity } from "@/lib/assistant";
import { audienceForRole } from "@/lib/audience";

type Result = { ok: boolean; error?: string; missing?: string[] };

/** Copy the answers that the rest of the app already uses onto the agent. */
function profileFrom(a: Answers) {
  const str = (k: string) => (typeof a[k] === "string" ? (a[k] as string).trim() : "");
  const niches = Array.isArray(a.niches) ? a.niches : [];
  const data: Record<string, string> = {};
  if (str("brokerage")) data.brokerage = str("brokerage");
  if (str("city")) data.city = str("city");
  if (str("country")) data.country = str("country") === "United States" ? "US" : "CA";
  if (str("timezone")) data.timezone = str("timezone");
  // The weekly topic templates read "{niche}" as one phrase, so keep the main focus only.
  if (niches.length) data.niche = niches[0];
  if (str("brandPrimary")) data.brandPrimary = str("brandPrimary");
  if (str("brandSecondary")) data.brandSecondary = str("brandSecondary");
  return data;
}

async function saveSocials(agentId: string, a: Answers) {
  for (const s of SOCIAL_FIELDS) {
    const handle = typeof a[s.key] === "string" ? (a[s.key] as string).trim().slice(0, 200) : "";
    const existing = await prisma.socialAccount.findFirst({ where: { agentId, platform: s.platform } });
    if (handle) {
      if (existing) await prisma.socialAccount.update({ where: { id: existing.id }, data: { handle } });
      else await prisma.socialAccount.create({ data: { agentId, platform: s.platform, handle, connected: false } });
    } else if (existing && !existing.connected) {
      await prisma.socialAccount.delete({ where: { id: existing.id } });
    }
  }
}

/**
 * Saves answers as the client goes (every "Next"), merged over what's saved.
 * Only works while onboarding (questionnaire or setup), so the dashboard
 * Settings stay the place to change things once live.
 */
export async function saveOnboardingAnswers(raw: unknown): Promise<Result> {
  const agent = await getCurrentAgent();
  if (!agent) return { ok: false, error: "Please log in again." };
  if (agent.onboardingStage === "live" && !agent.isOwner) return { ok: false, error: "Your dashboard is already open. Change these in Settings." };
  if (agent.isOwner && agent.onboardingStage === "live") return { ok: true }; // owner preview: nothing saved

  const merged = matchFocusToRole({ ...parseAnswers(agent.onboarding), ...cleanAnswers(raw, TIMEZONES) });
  await prisma.agent.update({ where: { id: agent.id }, data: { onboarding: merged, ...profileFrom(merged) } });
  await saveSocials(agent.id, merged);
  revalidatePath("/onboarding");
  return { ok: true };
}

/** Final submit: checks required answers, then moves the client to "setup", where they upload their files. */
export async function submitOnboarding(raw: unknown): Promise<Result> {
  const saved = await saveOnboardingAnswers(raw);
  if (!saved.ok) return saved;
  const agent = await getCurrentAgent();
  if (!agent) return { ok: false, error: "Please log in again." };
  if (agent.isOwner && agent.onboardingStage === "live") return { ok: true }; // owner preview

  const answers = parseAnswers(agent.onboarding);
  const missing = missingRequired(answers, agent.plan);
  if (missing.length) return { ok: false, error: "A few things are still missing.", missing };

  const first = agent.onboardingStage === "questionnaire";
  await prisma.agent.update({
    where: { id: agent.id },
    data: { onboardingStage: first ? "setup" : agent.onboardingStage, onboardingSubmittedAt: new Date() },
  });

  if (first && audienceForRole(answers.role) === "broker") {
    // The welcome draft was made at signup, before we knew what they do.
    await prisma.contentItem.updateMany({
      where: { agentId: agent.id, status: "draft", typeLabel: "Meet the Agent" },
      data: { title: "Welcome: Meet Your Broker", typeLabel: "Meet Your Broker", caption: "Hi, I'm your local mortgage broker. Here's how I can help with your purchase, renewal or refinance." },
    });
  }
  if (first) {
    await logActivity(agent.id, "info", "Got your answers. I'm planning your first week now, and your dashboard opens as soon as your posting account is ready.");
    // Start ideation right away: the first week's plan is written from the answers.
    try {
      const fresh = await prisma.agent.findUnique({ where: { id: agent.id } });
      if (fresh) await ensureWeekPlan(fresh);
    } catch (e) {
      console.error("[onboarding] first plan failed, the dashboard will retry:", e);
    }
  }
  revalidatePath("/onboarding");
  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${agent.id}`);
  return { ok: true };
}
