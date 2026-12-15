import Anthropic from "@anthropic-ai/sdk";

// Free-text answers for "Ask your assistant" (questions, CMA outlines).
// Real Claude when ANTHROPIC_API_KEY is set; null otherwise, and the caller
// falls back to built-in answers.
const MODEL = "claude-haiku-5-5";

export type AssistantText = (system: string, prompt: string) => Promise<string>;

export const assistantText: AssistantText | null = process.env.ANTHROPIC_API_KEY
  ? async (system, prompt) => {
      const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
      const msg = await client.messages.create({
        model: MODEL,
        max_tokens: 900,
        system,
        messages: [{ role: "user", content: prompt }],
      });
      return msg.content
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("")
        .trim();
    }
  : null;
