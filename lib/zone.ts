// Time-zone helpers for the weekly cycle. Every deadline runs in the agent's own
// time zone: scripts out Thu/Fri, review until Sunday 9pm, production overnight,
// Monday the agent only approves posts.

export const LOCK_HOUR = 21; // Sunday 9pm local

type Parts = { year: number; month: number; day: number; hour: number; minute: number; weekday: number };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function safeZone(tz: string | null | undefined): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz || "America/Edmonton" });
    return tz || "America/Edmonton";
  } catch {
    return "America/Edmonton";
  }
}

export function zonedParts(date: Date, tz: string): Parts {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: safeZone(tz),
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hourCycle: "h23",
  });
  const get = (t: string) => f.formatToParts(date).find((p) => p.type === t)?.value ?? "0";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
    weekday: WEEKDAYS.indexOf(get("weekday")),
  };
}

/** The UTC instant of a wall-clock time in a zone (handles DST by re-checking). */
export function zonedToUtc(year: number, month: number, day: number, hour: number, minute: number, tz: string): Date {
  let guess = Date.UTC(year, month - 1, day, hour, minute);
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(guess), tz);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    guess += Date.UTC(year, month - 1, day, hour, minute) - asUtc;
  }
  return new Date(guess);
}

/** The next Sunday 9pm (local) at or after `now`. This is the plan's week key. */
export function nextLock(now: Date, tz: string): Date {
  const p = zonedParts(now, tz);
  let daysAhead = (7 - p.weekday) % 7;
  if (daysAhead === 0 && (p.hour > LOCK_HOUR || (p.hour === LOCK_HOUR && p.minute > 0))) daysAhead = 7;
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day + daysAhead));
  return zonedToUtc(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), LOCK_HOUR, 0, tz);
}

export type Stage = "approve" | "posting" | "review" | "production";

/**
 * Where the agent is in the week:
 * - approve (Monday): this week's content is ready; approve posts.
 * - posting (Tue to Wed): posts are going out.
 * - review (Thu to Sun 9pm): next week's scripts are out; review and pick.
 * - production (Sun 9pm to Mon 6am): we're building.
 */
export function stageAt(now: Date, tz: string): Stage {
  const p = zonedParts(now, tz);
  if (p.weekday === 1 && p.hour < 6) return "production";
  if (p.weekday === 0 && p.hour >= LOCK_HOUR) return "production";
  if (p.weekday === 1) return "approve";
  if (p.weekday >= 2 && p.weekday <= 3) return "posting";
  return "review";
}

export function formatLocal(date: Date, tz: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: safeZone(tz), ...opts }).format(date);
}

/** "2 days 5 hours", "5 hours", "40 minutes". */
export function timeLeft(to: Date, now: Date): string {
  const ms = to.getTime() - now.getTime();
  if (ms <= 0) return "now";
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  if (d > 0) return `${d} day${d > 1 ? "s" : ""}${h ? ` ${h} hour${h > 1 ? "s" : ""}` : ""}`;
  if (h > 0) return `${h} hour${h > 1 ? "s" : ""}`;
  return `${mins} minute${mins === 1 ? "" : "s"}`;
}

export const TIMEZONES = [
  "America/St_Johns",
  "America/Halifax",
  "America/Toronto",
  "America/New_York",
  "America/Chicago",
  "America/Winnipeg",
  "America/Regina",
  "America/Edmonton",
  "America/Denver",
  "America/Phoenix",
  "America/Vancouver",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];
