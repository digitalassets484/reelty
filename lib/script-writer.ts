// The one way the app gets a script written: builds the request from the agent,
// calls the writer, falls back when the AI is slow or down, and for mortgage
// brokers checks the result against the advertising rules. Server only.
import type { Agent } from "@prisma/client";
import { scriptProvider } from "./integrations";
import { MockClaude } from "./integrations/claude";
import type { ScriptRequest, ScriptResult } from "./integrations/types";
import { audienceOf } from "./audience";
import { brokerLine, brokerProblems, countryOf, scrubBrokerCopy, withBrokerLine } from "./broker";
import { clientBrief } from "./onboarding";

export type WrittenScript = ScriptResult & {
  /** Set when we had to leave something out, so the client knows why. */
  notice?: string;
  _fallback?: boolean;
};

export async function writeScriptFor(
  agent: Agent,
  videoType: string,
  inputs: Record<string, string>,
  timeoutMs?: number,
): Promise<WrittenScript> {
  const audience = audienceOf(agent);
  const req: ScriptRequest = {
    videoType,
    brokerage: agent.brokerage || "your brokerage",
    agentName: agent.name,
    inputs,
    area: `${agent.city}, ${agent.country === "US" ? "USA" : "Canada"}`,
    clientBrief: clientBrief(agent.onboarding) || undefined,
    audience,
    country: countryOf(agent.country),
  };

  const write = async (): Promise<WrittenScript> => {
    const first = await scriptProvider.write(req);
    if (audience !== "broker") return first;
    const problems = brokerProblems(first, req);
    if (!problems.length) return first;
    // One more try, told exactly what was wrong. What's still wrong is cut below.
    return scriptProvider.write({ ...req, avoid: problems });
  };

  let result: WrittenScript;
  try {
    result = await (timeoutMs ? withTimeout(write(), timeoutMs) : write());
  } catch (e) {
    console.error("[script] provider failed, using the built-in writer:", e);
    result = { ...(await new MockClaude().write(req)), _fallback: true };
  }
  return audience === "broker" ? finishBroker(agent, req, result) : result;
}

function finishBroker(agent: Agent, req: ScriptRequest, r: WrittenScript): WrittenScript {
  const problems = brokerProblems(r, req);
  const clean = problems.length ? { ...r, ...scrubBrokerCopy(r, req) } : r;
  return {
    ...clean,
    caption: withBrokerLine(clean.caption, agent),
    disclosure: brokerLine(agent),
    notice: problems.length ? `To keep you compliant, I left out ${problems.join(", ")}.` : undefined,
  };
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    p,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("script timeout")), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
