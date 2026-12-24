// Who the client is. The site speaks to realtors by default; mortgage brokers
// get their own weekly plan, script rules, questions and wording.
// The answer comes from "What do you do?" in the onboarding questionnaire (or
// Settings). Safe to import from client components.

export type Audience = "realtor" | "broker";

export const BROKER_ROLE = "Mortgage broker";

/** Role answer -> audience. Anyone who isn't a mortgage broker gets the realtor version. */
export function audienceForRole(role: unknown): Audience {
  return role === BROKER_ROLE ? "broker" : "realtor";
}

/** Audience of a saved agent, from their onboarding answers. */
export function audienceOf(agent: { onboarding?: unknown }): Audience {
  const o = agent.onboarding;
  return audienceForRole(o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, unknown>).role : undefined);
}
