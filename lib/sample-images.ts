// Sample images shown wherever we don't have the agent's real content yet
// (design picks, picture-post templates, Library items still in production).
// They come from our own Reelty sample set in /public/samples. Replace a file,
// or point a key at a new one, when better samples exist: every screen updates.

import type { Audience } from "./audience";

const S = (name: string) => `/samples/${name}.jpg`;

/** Whose samples to show. Omitted = realtor. */
type Who = { audience: Audience; country: string };

// Mortgage broker samples. The renewal and rate-news designs are Canadian, so US brokers see others.
function brokerSample(key: string, country: string): string | null {
  const us = country === "US";
  if (/tip|quote|myth|question|self/i.test(key)) return S("mb-self-employed");
  if (/moment|renew/i.test(key)) return S(us ? "mb-before-closing" : "mb-renewal");
  if (/local-update|rate/i.test(key)) return S(us ? "v-data-reel" : "mb-rate-news");
  if (/marketing|checklist|pre-approval|^picture$/i.test(key)) return S("mb-preapproval");
  return null;
}

/** By content type key (lib/plans.ts), picture template id, or video type id. */
const BY_KEY: Record<string, string> = {
  // weekly plan / content types
  "local-update": S("v-market-update"),
  avatar: S("v-talking-head"),
  voiceover: S("city-aerial"),
  "breaking-news": S("v-breaking-news"),
  "market-update": S("v-data-reel"),
  tour: S("v-tour"),
  "premium-tour": S("home-exterior"),
  marketing: S("marketing"),
  gallery: S("gallery"),
  picture: S("just-listed"),
  "footage-edit": S("home-interior"),
  cma: S("v-data-reel"),
  // picture-post templates
  "just-listed": S("just-listed"),
  "open-house": S("open-house"),
  "just-sold": S("just-sold"),
  quote: S("tip-quote"),
  holiday: S("holiday"),
  // video types (Make a video)
  "new-listing": S("v-new-listing"),
  "hosted-home-tour": S("v-hosted-tour"),
  "listing-spotlight": S("home-exterior"),
  "meet-the-agent": S("v-meet-agent"),
  neighbourhood: S("city-aerial"),
  "buyer-seller-tip": S("v-buyer-tip"),
  "property-tour": S("v-tour"),
  "talking-head": S("v-talking-head"),
  "data-reel": S("v-data-reel"),
};

/** Library items carry a human label ("New Listing", "Picture Post"); match on words. */
const BY_LABEL: [RegExp, string][] = [
  [/breaking/i, S("v-breaking-news")],
  [/premium|cinematic/i, S("home-exterior")],
  [/tour/i, S("v-tour")],
  [/just sold|sold/i, S("just-sold")],
  [/open house/i, S("open-house")],
  [/listing|listed/i, S("just-listed")],
  [/market|data/i, S("v-data-reel")],
  [/local/i, S("v-market-update")],
  [/meet/i, S("v-meet-agent")],
  [/tip|quote/i, S("tip-quote")],
  [/gallery|carousel/i, S("gallery")],
  [/holiday|christmas|greeting/i, S("holiday")],
  [/marketing|design/i, S("marketing")],
  [/neighbourhood|neighborhood/i, S("city-aerial")],
];

export function sampleImage(keyOrLabel: string | null | undefined, kind?: "video" | "picture", who?: Who): string {
  const broker = who?.audience === "broker";
  if (broker && keyOrLabel) {
    const hit = brokerSample(keyOrLabel, who.country);
    if (hit) return hit;
  }
  if (keyOrLabel) {
    if (BY_KEY[keyOrLabel]) return BY_KEY[keyOrLabel];
    const hit = BY_LABEL.find(([re]) => re.test(keyOrLabel));
    if (hit) return hit[1];
  }
  return kind === "picture" ? S(broker ? "mb-preapproval" : "just-listed") : S("v-talking-head");
}

/** Design-pick tiles: match the option's name ("Seller tip carousel", "Christmas greeting"). */
export function designSample(label: string, who?: Who): string {
  if (/holiday|christmas|new year|valentine|halloween|canada day|independence|patrick|greeting/i.test(label)) return S("holiday");
  if (who?.audience === "broker") return brokerSample(label, who.country) ?? S("mb-preapproval");
  if (/market|snapshot|numbers/i.test(label)) return S("v-data-reel");
  if (/myth|fact|quote/i.test(label)) return S("tip-quote");
  if (/seller|tip|carousel/i.test(label)) return S("marketing");
  return S("marketing");
}
