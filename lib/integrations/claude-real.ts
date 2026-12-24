import Anthropic from "@anthropic-ai/sdk";
import type { ScriptProvider, ScriptRequest, ScriptResult } from "./types";
import { VOICE, templateBrief } from "@/lib/content-templates";

// Real Claude script writer. Used when ANTHROPIC_API_KEY is set.
// Haiku keeps script generation at pennies, so rewrites stay free for agents.
const MODEL = "claude-haiku-5-5";

const SYSTEM = `You write short-form vertical (9:16) social video scripts for a real estate agent.
Voice: ${VOICE}
The agent's own digital twin presents every video, so write in the first person as the agent.
When a production template is given, follow its beats, order and length exactly.
Without one, keep it speakable in 20-40 seconds. Never exceed 60 seconds.
The caption follows: hook restated in text, one line of value, a soft CTA (comment or DM),
with 1-2 emojis at most. Always include a brokerage disclosure line.
Return ONLY valid minified JSON (no markdown fences) with keys:
hook (string), script (string), caption (string), hashtags (string array of 3-5),
disclosure (string), onScreen (string: the bold on-screen headline or stat).`;

export class ClaudeClient implements ScriptProvider {
  private client: Anthropic;
  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async write(req: ScriptRequest): Promise<ScriptResult> {
    const msg = await this.client.messages.create({
      model: MODEL,
      max_tokens: 900,
      system: SYSTEM,
      messages: [{ role: "user", content: buildUserPrompt(req) }],
    });

    const text = msg.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();

    const json = extractJson(text);
    const fallbackDisclosure = `${req.agentName}, ${req.brokerage}. Not intended to solicit properties already listed.`;

    return {
      hook: str(json.hook),
      script: str(json.script),
      caption: str(json.caption),
      hashtags: Array.isArray(json.hashtags) ? json.hashtags.map(String) : [],
      disclosure: str(json.disclosure) || fallbackDisclosure,
      onScreen: str(json.onScreen) || undefined,
    };
  }
}

function buildUserPrompt(req: ScriptRequest): string {
  const details = Object.entries(req.inputs)
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n");

  const brief = templateBrief(req.videoType);
  return `Agent: ${req.agentName} (${req.brokerage}), ${req.area || "Calgary, Alberta"}.
${req.clientBrief ? `About the agent, in their own words (match their tone, speak to their ideal client, follow "never say" and add any required compliance text):\n${req.clientBrief}\n` : ""}Video type: ${req.videoType}
${brief ? `Production template:\n${brief}\n` : ""}Details:
${details || "(none provided)"}

Write the hook, the spoken script, a caption, hashtags, and the disclosure.`;
}

function extractJson(text: string): Record<string, unknown> {
  try {
    return JSON.parse(text);
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]);
      } catch {
        /* fall through */
      }
    }
    return {};
  }
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
