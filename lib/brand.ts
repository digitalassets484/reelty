// The product name, in one place. The name is still being decided, so every
// page, email and prompt reads it from here: change `name` and the whole site follows.
// (Video files in public/videos say the name out loud and have to be re-made separately.)
export const BRAND = {
  name: "Reelty",
  tagline: "Listing in. Post out.",
} as const;

// Label of the in-app assistant ("Ask <name>").
export const ASSISTANT_LABEL = `Ask ${BRAND.name}`;

// "Book a call" opens this booking page: Social Content Consultation, 15 min, in
// Peter's (temporary) GHL calendar. Change it here when the GHL account moves.
// NEXT_PUBLIC_BOOK_CALL_URL overrides it; set it to an empty value to hide every
// Book a call button.
const DEFAULT_BOOK_CALL_URL = "https://api.leadconnectorhq.com/widget/bookings/social-content-consultation";
export const BOOK_CALL_URL = (process.env.NEXT_PUBLIC_BOOK_CALL_URL ?? DEFAULT_BOOK_CALL_URL).trim();
