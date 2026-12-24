// Production templates per video type, from "[C] Content Templates.md".
// Used two ways: shown to the agent as a beat guide in Create, and sent to
// Claude so every script follows the same proven structure.
// Voice for all of them: casual, confident, concrete, never cheesy or salesy.

import type { Audience } from "./audience";
import { BROKER_TEMPLATES } from "./broker";

export type Beat = { label: string; secs: string; pattern: string };

export type ContentTemplate = {
  /** Target spoken length in seconds (max 60). */
  lengthSec: [number, number];
  beats: Beat[];
  /** What goes on screen (headline, stat, ribbon). */
  onScreen: string;
  /** Base hashtags; Claude adds 1 topic or community tag. */
  hashtags: string[];
  /** How the agent's face shows up (every piece must carry it). */
  presenter: string;
  notes?: string;
};

export const VOICE =
  "Casual, confident, concrete. Never cheesy or salesy. Sounds like a real local agent talking to a friend.";

export const CONTENT_TEMPLATES: Record<string, ContentTemplate> = {
  "breaking-news": {
    lengthSec: [20, 45],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "“[City] just ___ — and if you [own / are buying] here, this changes things.”" },
      { label: "What happened", secs: "3–12", pattern: "Plain facts, 1–2 sentences, no jargon. “Here's the deal: ___.”" },
      { label: "So what (your take)", secs: "12–35", pattern: "“What most people are missing is ___. For [buyers/sellers], that means ___.”" },
      { label: "CTA", secs: "35–45", pattern: "Soft, conversation-opening. “Agree? Drop a comment.” / “Want my read on your place? DM me.”" },
    ],
    onScreen: "Bold headline of the core fact, e.g. “PROPERTY TAXES ↑ 7%”.",
    hashtags: ["#yycrealestate", "#calgary", "#yyc", "#calgaryrealestate"],
    presenter: "Digital twin talking head.",
    notes: "Comment on the real-estate angle only. Stay out of partisan politics.",
  },
  "talking-head": {
    lengthSec: [20, 45],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "Stop the scroll and name why it matters to the viewer." },
      { label: "The point", secs: "3–30", pattern: "One idea, explained simply, with a concrete example." },
      { label: "CTA", secs: "30–45", pattern: "Soft: comment, save, or DM." },
    ],
    onScreen: "Short headline of the topic.",
    hashtags: ["#yycrealestate", "#calgaryrealtor", "#realestatetips"],
    presenter: "Digital twin talking head.",
  },
  "property-tour": {
    lengthSec: [30, 60],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "“Welcome to [address] — and wait till you see the [standout feature].”" },
      { label: "Walkthrough", secs: "3–40", pattern: "3–5 beats, one line each: kitchen → living → primary → yard/view → bonus. Lead with the feeling, not a spec dump." },
      { label: "Area / lifestyle", secs: "40–50", pattern: "“You're [walk to X / minutes from Y] — [who it's perfect for].”" },
      { label: "CTA", secs: "50–60", pattern: "“Want to see it in person? DM me or tap the link.”" },
    ],
    onScreen: "Price · beds/baths · address · “JUST LISTED” ribbon.",
    hashtags: ["#justlisted", "#yycrealestate", "#calgaryhomes"],
    presenter: "Digital twin in the bottom corner over the walkthrough footage.",
  },
  "premium-tour": {
    lengthSec: [30, 60],
    beats: [
      { label: "Cold open", secs: "0–3", pattern: "Twin hook: the single most impressive thing about the home." },
      { label: "Montage", secs: "3–45", pattern: "Fast cuts synced to the beat, push-ins on hero features. Short call-out per cut (3–6 words)." },
      { label: "Outro + CTA", secs: "45–60", pattern: "Twin outro: who it's for, then “DM me for a private showing.”" },
    ],
    onScreen: "Price/address stinger, feature call-outs on the cuts.",
    hashtags: ["#luxuryrealestate", "#yycrealestate", "#justlisted", "#calgaryhomes"],
    presenter: "Digital twin intro and outro (optional corner overlay).",
    notes: "Pro plan showpiece: cinematic, fast cuts, zoom in/out, music bed.",
  },
  "data-reel": {
    lengthSec: [20, 45],
    beats: [
      { label: "Twin cold open", secs: "0–3", pattern: "“Here's what [the numbers] say about [City] right now.”" },
      { label: "The data", secs: "3–30", pattern: "3–5 numbers that animate up over city b-roll. One short line per number." },
      { label: "So what + CTA", secs: "30–45", pattern: "One-line read for buyers or sellers, then “Want your neighbourhood's numbers? DM me.”" },
    ],
    onScreen: "Animated counts/bars over aerial city footage (real or licensed, never AI).",
    hashtags: ["#yycrealestate", "#calgary", "#calgarymarket", "#yyc"],
    presenter: "Digital twin cold open and sign-off; data animates over b-roll between.",
    notes: "Also the engine for breaking news or market updates when the news is a number.",
  },
  "market-update": {
    lengthSec: [30, 55],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "“[Area]'s median just [moved] — here's what it means for you.”" },
      { label: "The number", secs: "3–15", pattern: "One clean stat, said plainly and shown on screen." },
      { label: "So what", secs: "15–40", pattern: "The agent's read for buyers or sellers (pick one per video)." },
      { label: "CTA", secs: "40–55", pattern: "“Want your neighbourhood's numbers? DM me.”" },
    ],
    onScreen: "Headline stat + a simple chart or arrow.",
    hashtags: ["#calgarymarket", "#yycrealestate", "#marketupdate"],
    presenter: "Digital twin talking head.",
  },
  neighbourhood: {
    lengthSec: [30, 55],
    beats: [
      { label: "Hook", secs: "0–3", pattern: "“Why everyone's talking about [neighbourhood].”" },
      { label: "The vibe", secs: "3–35", pattern: "3 concrete things locals love: a spot, a walk, a feeling." },
      { label: "Who it's for", secs: "35–45", pattern: "The buyer who'd love it here." },
      { label: "CTA", secs: "45–55", pattern: "“Curious what's available here? DM me.”" },
    ],
    onScreen: "Neighbourhood name + 1 standout line.",
    hashtags: ["#yycliving", "#calgaryneighbourhoods", "#yycrealestate"],
    presenter: "Digital twin talking head.",
  },
};

export function templateFor(videoType: string, audience: Audience = "realtor"): ContentTemplate | undefined {
  return (audience === "broker" ? BROKER_TEMPLATES : CONTENT_TEMPLATES)[videoType];
}

/** Plain-text version of a template, for the Claude prompt. */
export function templateBrief(videoType: string, audience: Audience = "realtor"): string {
  const t = templateFor(videoType, audience);
  if (!t) return "";
  const beats = t.beats.map((b) => `- ${b.label} (${b.secs}s): ${b.pattern}`).join("\n");
  return `Length: ${t.lengthSec[0]}–${t.lengthSec[1]} seconds spoken (never over 60).
Beats, in order:
${beats}
On screen: ${t.onScreen}
Presenter: ${t.presenter}
Base hashtags: ${t.hashtags.join(" ")} (+1 topic or community tag)${t.notes ? `\nNotes: ${t.notes}` : ""}`;
}
