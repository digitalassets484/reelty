// The product name, in one place. The name is still being decided, so every
// page, email and prompt reads it from here: change `name` and the whole site follows.
// (Video files in public/videos say the name out loud and have to be re-made separately.)
export const BRAND = {
  name: "Reelty",
  tagline: "Listing in. Post out.",
} as const;

// Label of the in-app assistant ("Ask <name>").
export const ASSISTANT_LABEL = `Ask ${BRAND.name}`;

// "Book a call" opens this calendar link. Leave NEXT_PUBLIC_BOOK_CALL_URL empty
// and every Book a call button stays hidden.
export const BOOK_CALL_URL = (process.env.NEXT_PUBLIC_BOOK_CALL_URL || "").trim();
