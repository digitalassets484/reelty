import { mockBrokerScript } from "../broker";
import type { ScriptProvider, ScriptRequest, ScriptResult } from "./types";

// MOCK Claude script writer.
// Phase 2: call the Claude Messages API with a real-estate system prompt.
// Cost is pennies, so script revisions stay free for the agent.
export class MockClaude implements ScriptProvider {
  async write(req: ScriptRequest): Promise<ScriptResult> {
    await delay(600);
    if (req.audience === "broker") return mockBrokerScript(req);
    const i = req.inputs;
    const disclosure = `${req.agentName}, ${req.brokerage}. Not intended to solicit properties already listed.`;

    // Video Agent: a free-form prompt instead of a structured format.
    if (req.videoType === "video-agent") {
      const p = (i.prompt || "").trim();
      const firstSentence = p.split(/[.!?\n]/)[0]?.trim() || "my latest update";
      return {
        hook: p ? (p.length > 64 ? firstSentence : p) : "You're going to want to see this.",
        script: `${p || "Here's my latest update."}\n\nThat's the short version. If you've got questions or you're thinking about your next move, send me a message and let's talk.`,
        caption: `${firstSentence}. DM me and let's chat. 🏡`,
        hashtags: ["#yycrealestate", "#calgaryrealtor", "#realestate", "#yyc"],
        disclosure,
      };
    }

    const byType: Record<string, ScriptResult> = {
      "breaking-news": {
        hook: `${i.area || "Calgary"} just ${lc(i.topic) || "made a big move"}, and if you own or are buying here, this changes things.`,
        script: `${i.area || "Calgary"} just ${lc(i.topic) || "made a big move"}, and if you own or are buying here, this changes things. Here's the deal: ${i.facts || "it's a real shift in how things work."} What most people are missing is this: ${i.take || "it affects what your home is worth."} Agree? Drop a comment. Want my read on your place? DM me.`,
        caption: `${i.topic || "Big news for homeowners"}. ${i.take || ""} Questions? DM me.`,
        hashtags: ["#yycrealestate", "#calgary", "#yyc", "#calgaryrealestate"],
        disclosure,
        onScreen: (i.topic || "BREAKING").toUpperCase(),
      },
      "property-tour": {
        hook: `Welcome to ${i.address || "this home"}, and wait till you see the ${firstItem(i.rooms) || "kitchen"}.`,
        script: `Welcome to ${i.address || "this home"}${i.price ? `, listed at ${i.price}` : ""}. ${i.rooms ? `Let's walk it: ${i.rooms}.` : "Let's walk it."} ${i.beds ? i.beds + ", and every room earns its keep." : ""} ${i.area ? `You're ${i.area}.` : ""} Want to see it in person? DM me or tap the link.`,
        caption: `🏡 JUST LISTED${i.address ? `: ${i.address}` : ""}${i.price ? ` · ${i.price}` : ""}. ${i.rooms || ""} DM me for a private showing.`,
        hashtags: ["#justlisted", "#yycrealestate", "#calgaryhomes"],
        disclosure,
        onScreen: [i.price, i.beds, i.address].filter(Boolean).join(" · ") || "JUST LISTED",
      },
      "premium-tour": {
        hook: `You haven't seen a home like ${i.address || "this one"}.`,
        script: `[Intro] You haven't seen a home like ${i.address || "this one"}.\n[Montage call-outs] ${(i.highlights || "Skyline views, chef's kitchen, primary retreat").split(/,|\n/).map((s) => s.trim()).filter(Boolean).join(" / ")}\n[Outro] ${i.price ? `Offered at ${i.price}. ` : ""}If this is your next move, DM me for a private showing.`,
        caption: `✨ ${i.address || "Now showing"}${i.price ? ` · ${i.price}` : ""}. ${i.highlights || ""} Private showings by appointment.`,
        hashtags: ["#luxuryrealestate", "#yycrealestate", "#justlisted", "#calgaryhomes"],
        disclosure,
        onScreen: [i.price, i.address].filter(Boolean).join(" · "),
      },
      "talking-head": {
        hook: i.topic ? `${i.topic}. Let me explain.` : "Here's something nobody tells you.",
        script: `${i.topic ? `${i.topic}.` : "Quick one."} ${i.angle || "Here's what I've learned after years of doing this."} If that helped, save it, and send me a message if you want to talk it through.`,
        caption: `${i.topic || ""}. ${i.angle || ""} Save this for later.`,
        hashtags: ["#yycrealestate", "#calgaryrealtor", "#realestatetips"],
        disclosure,
        onScreen: (i.topic || "").toUpperCase(),
      },
      "data-reel": {
        hook: `Here's what the numbers say about ${i.area || "Calgary"} right now.`,
        script: `[Twin] Here's what the numbers say about ${i.area || "Calgary"} right now.\n[Data over b-roll] ${i.headline || ""}\n${i.numbers || "Sales up, inventory tight, prices steady."}\n[Twin] ${i.take || "Here's the takeaway."} Want your neighbourhood's numbers? DM me.`,
        caption: `📊 ${i.headline || `${i.area || "Calgary"} by the numbers`}. ${i.take || ""} Want your neighbourhood's numbers? DM me.`,
        hashtags: ["#yycrealestate", "#calgary", "#calgarymarket", "#yyc"],
        disclosure,
        onScreen: (i.headline || "BY THE NUMBERS").toUpperCase(),
      },
      "new-listing": {
        hook: `Just listed${i.address ? ` at ${i.address}` : ""} — and it won't last.`,
        script: `Just listed${i.address ? ` at ${i.address}` : ""}${i.price ? `, offered at ${i.price}` : ""}. ${i.beds ? i.beds + ". " : ""}${i.highlights || "A home that checks every box."} If you've been waiting for the right one, this is it. DM me and I'll get you in before the weekend.`,
        caption: `🏡 JUST LISTED${i.address ? ` — ${i.address}` : ""}${i.price ? ` · ${i.price}` : ""}. ${i.highlights || ""} Tap the link or DM me for a private showing.`,
        hashtags: ["#yycrealestate", "#calgaryhomes", "#justlisted", "#yycliving"],
        disclosure,
      },
      "just-sold": {
        hook: `SOLD${i.daysOnMarket ? ` in ${i.daysOnMarket}` : ""}.`,
        script: `Another one sold${i.address ? ` at ${i.address}` : ""}${i.daysOnMarket ? ` — ${i.daysOnMarket} on market` : ""}. ${i.note || "The right strategy makes all the difference."} If you're thinking about selling, let's talk about what your home could do in this market.`,
        caption: `✅ JUST SOLD${i.daysOnMarket ? ` in ${i.daysOnMarket}` : ""}. ${i.note || ""} Thinking of selling? Let's chat.`,
        hashtags: ["#justsold", "#yycrealestate", "#calgaryrealtor", "#soldbypeter"],
        disclosure,
      },
      "market-update": {
        hook: `${i.area || "Calgary"}'s market just shifted.`,
        script: `Quick ${i.area || "Calgary"} market update. ${i.stat || "Prices are moving."} ${i.take || "Here's what that means for you this month."} Want the full picture for your neighbourhood? Send me a message.`,
        caption: `📈 ${i.area || "Calgary"} MARKET UPDATE. ${i.stat || ""} ${i.take || ""}`,
        hashtags: ["#calgarymarket", "#yycrealestate", "#marketupdate", "#realestatetips"],
        disclosure,
      },
      neighbourhood: {
        hook: `Why everyone's moving to ${i.area || "this neighbourhood"}.`,
        script: `Let's talk about ${i.area || "this neighbourhood"}. ${i.lovePoints || "Great walkability, strong community, and homes with character."} It's one of my favourite pockets of the city. Curious what's available here? I've got you.`,
        caption: `📍 NEIGHBOURHOOD SPOTLIGHT: ${i.area || ""}. ${i.lovePoints || ""}`,
        hashtags: ["#yycliving", "#calgaryneighbourhoods", `#${(i.area || "calgary").replace(/\s+/g, "").toLowerCase()}`],
        disclosure,
      },
      "buyer-seller-tip": {
        hook: `The ${i.topic || "one thing"} most people get wrong.`,
        script: `Here's a quick tip on ${i.topic || "buying and selling"}. ${i.angle || "A small detail that saves big money."} Save this one and send me a message if you want help applying it to your situation.`,
        caption: `💡 TIP: ${i.topic || ""}. ${i.angle || ""} Save this 👆`,
        hashtags: ["#realestatetips", "#yycrealestate", "#homebuyingtips"],
        disclosure,
      },
    };

    return byType[req.videoType] ?? byType["new-listing"];
  }
}

function lc(s?: string) {
  const t = (s || "").trim();
  return t ? t.charAt(0).toLowerCase() + t.slice(1) : "";
}

function firstItem(s?: string) {
  return (s || "").split(/,|\n/)[0]?.trim().toLowerCase() || "";
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
