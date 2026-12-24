"use server";

import type { Agent } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionAgentId } from "@/lib/auth";
import {
  addPlanItem,
  answerQuestion,
  cmaOutline,
  creditSummary,
  ensureWeekPlan,
  interpret,
  logActivity,
} from "@/lib/assistant";
import { canOrder, contentType, creditsFor, swapsFor, type ContentTypeKey } from "@/lib/plans";
import { hasAccess } from "@/lib/access";
import { audienceForRole, audienceOf, BROKER_ROLE } from "@/lib/audience";
import { bannedClaims } from "@/lib/broker";
import { parseAnswers } from "@/lib/onboarding";
import { TIMEZONES, nextLock, safeZone } from "@/lib/zone";

type Result = { ok: true; [k: string]: unknown } | { ok: false; error: string; needBorrow?: number };

async function me() {
  const id = await getSessionAgentId();
  if (!id) return null;
  const agent = await prisma.agent.findUnique({ where: { id } });
  return agent && hasAccess(agent) ? agent : null;
}

async function myItem(agentId: string, id: string) {
  return prisma.planItem.findFirst({ where: { id, agentId } });
}

const EDITABLE = new Set(["review", "changes", "approved", "needs_input"]);

/** Open for edits: not yet in production and the Sunday 9pm deadline hasn't passed. */
function editable(item: { status: string; weekOf: Date }) {
  return EDITABLE.has(item.status) && item.weekOf.getTime() > Date.now();
}

function done() {
  revalidatePath("/dashboard", "layout");
}

export async function approvePlanItem(id: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || !editable(item)) return { ok: false, error: "This piece is already in production." };
  if (item.contentType === "marketing" && item.choice === null) return { ok: false, error: "Pick a design first." };
  await prisma.planItem.update({ where: { id }, data: { status: "approved", note: null } });
  done();
  return { ok: true };
}

export async function approveAllScripts(): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const lock = await ensureWeekPlan(agent);
  const r = await prisma.planItem.updateMany({
    where: { agentId: agent.id, weekOf: lock, status: "review", NOT: { contentType: "marketing" } },
    data: { status: "approved" },
  });
  if (r.count) await logActivity(agent.id, "script", `You approved ${r.count} script${r.count > 1 ? "s" : ""}.`);
  done();
  return { ok: true, count: r.count };
}

export async function requestChanges(id: string, note: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || !editable(item)) return { ok: false, error: "This piece is already in production." };
  const clean = note.trim().slice(0, 1000);
  if (!clean) return { ok: false, error: "Tell me what to change." };
  await prisma.planItem.update({ where: { id }, data: { status: "changes", note: clean } });
  await logActivity(agent.id, "script", `Revising "${item.title}": ${clean.slice(0, 80)}`);
  done();
  return { ok: true };
}

export async function savePlanItem(id: string, fields: { hook?: string; script?: string; caption?: string }): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || !editable(item)) return { ok: false, error: "This piece is already in production." };
  const data: { hook?: string; script?: string; caption?: string } = {};
  if (typeof fields.hook === "string") data.hook = fields.hook.slice(0, 500);
  if (typeof fields.script === "string") data.script = fields.script.slice(0, 5000);
  if (typeof fields.caption === "string") data.caption = fields.caption.slice(0, 2200);
  if (audienceOf(agent) === "broker") {
    const claims = bannedClaims(Object.values(data).join("\n"));
    if (claims.length) return { ok: false, error: `Please reword: I can't post ${claims.join(" or ")} for a mortgage broker.` };
  }
  await prisma.planItem.update({ where: { id }, data });
  done();
  return { ok: true };
}

export async function chooseDesign(id: string, choice: number): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || item.contentType !== "marketing" || !editable(item)) return { ok: false, error: "Can't change this design now." };
  const opts = item.options ? (JSON.parse(item.options) as unknown[]) : [];
  if (!Number.isInteger(choice) || choice < 0 || choice >= opts.length) return { ok: false, error: "Unknown design." };
  await prisma.planItem.update({ where: { id }, data: { choice, status: "approved", autoPicked: false } });
  done();
  return { ok: true };
}

/** Send what a tour/gallery/edit needs (listing link, footage link, notes). */
export async function provideInput(id: string, text: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || item.status !== "needs_input" || !editable(item)) return { ok: false, error: "Nothing needed here." };
  const clean = text.trim().slice(0, 2000);
  if (!clean) return { ok: false, error: item.contentType === "footage-edit" ? "Tell me where the clips are." : "Paste the listing link or tell me where the footage is." };
  await prisma.planItem.update({
    where: { id },
    data: {
      status: "approved",
      note: clean,
      needs: null,
      title: item.title.replace(/: add a listing$/, ""),
    },
  });
  await logActivity(agent.id, "script", `Got your details for "${item.title.replace(/: add a listing$/, "")}". I'll build it Sunday night.`);
  done();
  return { ok: true };
}

/** Swap a slot for another type at the same or lower cost (e.g. no listing this week). */
export async function swapPlanItem(id: string, to: ContentTypeKey): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || !editable(item)) return { ok: false, error: "This piece is already in production." };
  if (!swapsFor(item.contentType as ContentTypeKey, agent.plan, audienceOf(agent)).some((t) => t.key === to)) return { ok: false, error: "That swap isn't available." };
  const fresh = await addPlanItem(agent, to, item.weekOf);
  await prisma.planItem.update({ where: { id: fresh.id }, data: { slot: item.slot } });
  await prisma.planItem.delete({ where: { id } });
  await logActivity(agent.id, "script", `Swapped ${contentType(item.contentType, audienceOf(agent))?.label ?? "a piece"} for ${contentType(to, audienceOf(agent))!.label}.`);
  done();
  return { ok: true };
}

/**
 * Add an extra piece to this week. If it costs more than what's left, the agent
 * must approve borrowing the difference from next week's credits.
 */
export async function addExtra(type: ContentTypeKey, opts: { prompt?: string; borrow?: boolean } = {}): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const def = contentType(type, audienceOf(agent));
  if (!def || def.kind === "help" || !canOrder(type, agent.plan, audienceOf(agent))) return { ok: false, error: "Not available on your plan." };
  const lock = await ensureWeekPlan(agent);
  const items = await prisma.planItem.findMany({ where: { agentId: agent.id, weekOf: lock } });
  const sum = creditSummary(agent, items);
  const cost = creditsFor(type, agent.plan);
  const short = Math.max(0, cost - Math.max(0, sum.available));
  if (short > 0 && !opts.borrow) return { ok: false, error: `That's ${cost} credits and you have ${Math.max(0, sum.available)} left this week.`, needBorrow: short };
  if (short > 0 && short > Math.floor(sum.weekly / 2)) return { ok: false, error: "That's more than half of next week's credits. Ask the team about a top-up." };
  const item = await addPlanItem(agent, type, lock, { prompt: opts.prompt?.trim().slice(0, 1000) || undefined, borrow: short });
  await logActivity(
    agent.id,
    "credit",
    short > 0
      ? `Added ${def.label} (${cost} credits, ${short} borrowed from next week with your OK).`
      : `Added ${def.label} (${cost} credits).`,
  );
  done();
  return { ok: true, id: item.id };
}

export async function removeExtra(id: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const item = await myItem(agent.id, id);
  if (!item || item.slot !== "extra" || !editable(item)) return { ok: false, error: "Only extras not yet in production can be removed." };
  await prisma.planItem.delete({ where: { id } });
  await prisma.assistantRequest.updateMany({ where: { agentId: agent.id, planItemId: id }, data: { status: "proposed", planItemId: null } });
  await logActivity(agent.id, "credit", `Removed ${item.title}. ${item.credits} credits back.`);
  done();
  return { ok: true };
}

// ── Ask your assistant ─────────────────────────────────────────────────────

export async function askAssistant(prompt: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const clean = prompt.trim().slice(0, 1500);
  if (clean.length < 3) return { ok: false, error: "Tell me a bit more." };
  const it = interpret(clean, agent.plan, audienceOf(agent));

  let reply: string;
  let credits = 0;
  let status = "proposed";
  if (it.kind === "question") {
    reply = await answerQuestion(agent, clean);
    status = "done";
  } else if (it.kind === "cma") {
    reply = await cmaOutline(agent, clean);
    status = "done";
  } else {
    const type = it.contentType as ContentTypeKey;
    const def = contentType(type, audienceOf(agent))!;
    credits = creditsFor(type, agent.plan);
    const lock = await ensureWeekPlan(agent);
    const items = await prisma.planItem.findMany({ where: { agentId: agent.id, weekOf: lock } });
    const left = Math.max(0, creditSummary(agent, items).available);
    const needs = def.needs ? ` I'll need ${def.needs} from you.` : "";
    const est = def.estimate ? " (estimate: final price depends on the length)" : "";
    const article = /^[aeiou]/i.test(def.label) ? "an" : "a";
    reply = `I'll make this as ${article} ${def.label.toLowerCase()}: ${credits} credits${est}. You have ${left} left this week.${needs} Add it to this week's plan and I'll write it up for your review.`;
  }

  const r = await prisma.assistantRequest.create({
    data: { agentId: agent.id, prompt: clean, kind: it.kind, contentType: it.contentType, title: it.title, reply, credits, status },
  });
  done();
  return { ok: true, id: r.id };
}

export async function acceptRequest(requestId: string, borrow = false): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  const req = await prisma.assistantRequest.findFirst({ where: { id: requestId, agentId: agent.id } });
  if (!req || req.status !== "proposed" || !req.contentType) return { ok: false, error: "Already handled." };
  const res = await addExtra(req.contentType as ContentTypeKey, { prompt: req.prompt, borrow });
  if (!res.ok) return res;
  await prisma.assistantRequest.update({ where: { id: requestId }, data: { status: "added", planItemId: String(res.id) } });
  done();
  return { ok: true };
}

// ── Leads ──────────────────────────────────────────────────────────────────

const LEAD_STATUSES = new Set(["new", "auto_replied", "ai_replied", "contacted", "closed"]);

export async function setLeadStatus(id: string, status: string): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  if (!LEAD_STATUSES.has(status)) return { ok: false, error: "Unknown status." };
  const r = await prisma.lead.updateMany({ where: { id, agentId: agent.id }, data: { status } });
  if (!r.count) return { ok: false, error: "Lead not found." };
  done();
  return { ok: true };
}

// ── Assistant settings ─────────────────────────────────────────────────────

export async function updateAssistantSettings(formData: FormData) {
  const agent = await me();
  if (!agent) return;
  const city = String(formData.get("city") ?? "").trim().slice(0, 80);
  const country = String(formData.get("country") ?? "CA") === "US" ? "US" : "CA";
  const tz = String(formData.get("timezone") ?? "");
  const newTz = TIMEZONES.includes(tz) ? tz : agent.timezone;
  const oldLock = nextLock(new Date(), safeZone(agent.timezone));
  const newLock = nextLock(new Date(), safeZone(newTz));
  // Role and licence details live with the onboarding answers.
  const answers = parseAnswers(agent.onboarding);
  const text = (k: string) => String(formData.get(k) ?? "").trim().slice(0, 300);
  const role = formData.get("role") === "broker" ? BROKER_ROLE : audienceOf(agent) === "broker" ? "Realtor" : answers.role;
  const onboarding = {
    ...answers,
    ...(role ? { role } : {}),
    ...(formData.has("licence") ? { licensedName: text("licensedName"), licence: text("licence") } : {}),
  };
  const updated = await prisma.agent.update({
    where: { id: agent.id },
    data: { city: city || agent.city, country, timezone: newTz, onboarding },
  });
  // Keep this week's plan when the deadline moves to the new time zone.
  if (oldLock.getTime() !== newLock.getTime()) {
    await prisma.planItem.updateMany({ where: { agentId: agent.id, weekOf: oldLock }, data: { weekOf: newLock } });
  }
  const roleChanged = audienceForRole(role) !== audienceOf(agent);
  // Broker topics differ by country, so a country change needs a new plan too.
  if (roleChanged || (audienceForRole(role) === "broker" && country !== agent.country)) await replanWeek(updated, newLock);
  done();
}

/** Write this week's plan again for a new role or country, unless they've already worked on it. */
async function replanWeek(agent: Agent, lock: Date) {
  const items = await prisma.planItem.findMany({ where: { agentId: agent.id, weekOf: lock } });
  const untouched = items.every((i) => i.slot !== "extra" && !i.contentId && (i.status === "review" || i.status === "needs_input"));
  if (!untouched) {
    await logActivity(agent.id, "info", "Got it. You've already worked on this week's plan, so I kept it. Next week's follows your new settings.");
    return;
  }
  await prisma.planItem.deleteMany({ where: { id: { in: items.map((i) => i.id) } } });
  await ensureWeekPlan(agent);
}

export async function setAiReplies(value: boolean): Promise<Result> {
  const agent = await me();
  if (!agent) return { ok: false, error: "Please log in again." };
  if (value && agent.plan !== "Pro") return { ok: false, error: "AI replies come with Pro." };
  await prisma.agent.update({ where: { id: agent.id }, data: { aiRepliesOptIn: value } });
  await logActivity(agent.id, "lead", value ? "AI replies are on: I'll answer DMs and comments for you." : "AI replies are off.");
  done();
  return { ok: true };
}
