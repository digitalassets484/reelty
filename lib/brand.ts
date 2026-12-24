// The product name, in one place. The name is still being decided, so every
// page, email and prompt reads it from here: change `name` and the whole site follows.
// (Video files in public/videos say the name out loud and have to be re-made separately.)
export const BRAND = {
  name: "Reelty",
  tagline: "Listing in. Post out.",
} as const;

// Label of the in-app assistant ("Ask <name>").
export const ASSISTANT_LABEL = `Ask ${BRAND.name}`;
