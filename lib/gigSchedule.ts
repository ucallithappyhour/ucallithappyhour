/** Gig dates and times are venue-local Eastern Time, independent of the viewer. */
export const GIG_TIME_ZONE = "America/New_York";
const DAY = 86_400_000;


export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const ORDINALS = ["First", "Second", "Third", "Fourth", "Last"];
export function splitRecurrence(value: string | null) {
  const [pattern, end = ""] = (value || "One-Time").split(" · Ends ");
  return {pattern, end};
}
export function joinRecurrence(pattern: string, end: string) {
  return pattern !== "One-Time" && end ? pattern + " · Ends " + end : pattern;
}
function parseDate(date: string | null): number {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const n = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === date ? n : NaN;
}
function recurrenceRule(value: string | null) {
  const {pattern, end} = splitRecurrence(value);
  const ordinal = /^Monthly: (First|Second|Third|Fourth|Last) (Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)$/.exec(pattern);
  const custom = /^Every ([1-9][0-9]?) (weeks|months)$/.exec(pattern);
  if (ordinal) return {kind: "month" as const, interval: 1, ordinal: ORDINALS.indexOf(ordinal[1]), weekday: WEEKDAYS.indexOf(ordinal[2]), end};
  if (pattern === "Every Other Week") return {kind: "week" as const, interval: 2, ordinal: -1, weekday: -1, end};
  if (custom && Number(custom[1]) <= 52) return {kind: custom[2] === "weeks" ? "week" as const : "month" as const, interval: Number(custom[1]), ordinal: -1, weekday: -1, end};
  return {kind: pattern === "Weekly" ? "week" as const : pattern === "Monthly" ? "month" as const : "once" as const, interval: 1, ordinal: -1, weekday: -1, end};
}
export function isRecurring(value: string | null) {
  return recurrenceRule(value).kind !== "once";
}
function monthDistance(a: Date, b: Date) {
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
}
function occurrenceDay(anchor: number, rule: ReturnType<typeof recurrenceRule>, index: number) {
  if (rule.kind === "week") return anchor + index * rule.interval * 7 * DAY;
  if (rule.kind === "once") return anchor;
  const original = new Date(anchor);
  const year = original.getUTCFullYear(), month = original.getUTCMonth() + index * rule.interval;
  const last = new Date(Date.UTC(year, month + 1, 0));
  let date = Math.min(original.getUTCDate(), last.getUTCDate());
  if (rule.ordinal === 4) date = last.getUTCDate() - (last.getUTCDay() - rule.weekday + 7) % 7;
  else if (rule.ordinal >= 0) date = 1 + (rule.weekday - new Date(Date.UTC(year, month, 1)).getUTCDay() + 7) % 7 + 7 * rule.ordinal;
  return Date.UTC(year, month, date);
}
export function recurrenceError(gigDate: string, recurringType: string): string {
  const anchor = parseDate(gigDate);
  if (!Number.isFinite(anchor)) return "Choose a valid first gig date.";
  const rule = recurrenceRule(recurringType);
  if (rule.kind === "once" && splitRecurrence(recurringType).pattern !== "One-Time") return "Choose a valid recurrence.";
  if (rule.ordinal >= 0 && occurrenceDay(anchor, rule, 0) !== anchor) return "The first gig date must match the selected monthly weekday.";
  if (rule.end && (!Number.isFinite(parseDate(rule.end)) || parseDate(rule.end) < anchor)) return "The series end date must be on or after the first gig date.";
  return "";
}

export type ScheduledGig = {
  gig_date: string | null;
  start_time: string | null;
  end_time: string | null;
  recurring_type: string | null;
  excluded_dates?: string[] | null;
};

export type GigOccurrence<T extends ScheduledGig> = {
  gig: T;
  occurrenceDate: string;
  isPlaying: boolean;
  start: number;
};

function easternClock(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: GIG_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(now);
  const value = (name: string) => Number(parts.find(p => p.type === name)?.value);
  // A wall-clock comparison value, NOT a UTC instant to store in the database.
  return Date.UTC(value("year"), value("month") - 1, value("day"),
    value("hour"), value("minute"), value("second"));
}

export function easternDateKey(now = new Date()) {
  return new Date(easternClock(now)).toISOString().slice(0, 10);
}

function timeOffset(time: string | null) {
  if (!time || !/^\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(time)) return null;
  const [h, m, s = 0] = time.split(":").map(Number);
  return h < 24 && m < 60 && s < 60 ? ((h * 60 + m) * 60 + s) * 1000 : null;
}

/** Keep a show through its end (including midnight), then advance its recurrence. */
export function upcomingGigOccurrences<T extends ScheduledGig>(
  gigs: T[], now = new Date(), countPerGig = 4
): GigOccurrence<T>[] {
  const clock = easternClock(now);
  const earliest = Math.floor(clock / DAY) * DAY - DAY;
  const result: GigOccurrence<T>[] = [];
  for (const gig of gigs) {
    if (!gig.gig_date || !/^\d{4}-\d{2}-\d{2}$/.test(gig.gig_date)) continue;
    const anchor = Date.parse(`${gig.gig_date}T00:00:00Z`);
    if (!Number.isFinite(anchor) || new Date(anchor).toISOString().slice(0, 10) !== gig.gig_date) continue;
    const rule = recurrenceRule(gig.recurring_type);
    const original = new Date(anchor);
    const reference = new Date(earliest);
    const until = rule.end ? parseDate(rule.end) : Infinity;
    if (Number.isNaN(until)) continue;
    let index = rule.kind === "week" ? Math.max(0, Math.floor((earliest - anchor) / (7 * DAY * rule.interval)))
      : rule.kind === "month" ? Math.max(0, Math.floor(monthDistance(original, reference) / rule.interval)) : 0;
    let added = 0;
    const excluded = new Set(gig.excluded_dates ?? []);
    // At most the previous occurrence can have expired; allow an extra step.
    for (let attempts = 0; attempts < countPerGig + 3 + excluded.size; attempts++, index++) {
      const day = occurrenceDay(anchor, rule, index);
      if (day > until) break;
      if (day < anchor) continue;
      const startOffset = timeOffset(gig.start_time);
      const endOffset = timeOffset(gig.end_time);
      const start = day + (startOffset ?? 0);
      // Missing end time: keep the listing until midnight, without inventing a duration.
      const end = endOffset === null ? day + DAY
        : day + endOffset + (startOffset !== null && endOffset <= startOffset ? DAY : 0);
      const occurrenceDate = new Date(day).toISOString().slice(0, 10);
      if (end > clock && !excluded.has(occurrenceDate)) {
        result.push({gig, occurrenceDate,
          isPlaying: startOffset !== null && start <= clock && clock < end, start});
        added++;
      }
      if (rule.kind === "once" || added >= countPerGig) break;
    }
  }
  return result.sort((a, b) => Number(b.isPlaying) - Number(a.isPlaying)
    || (a.isPlaying ? b.start - a.start : a.start - b.start));
}

/** Verify user-supplied dates against the saved schedule before creating records. */
export function isScheduledOccurrence(gig: ScheduledGig, date: string): boolean {
  if (gig.excluded_dates?.includes(date)) return false;
  if (!gig.gig_date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const target = new Date(`${date}T00:00:00Z`);
  const anchor = new Date(`${gig.gig_date}T00:00:00Z`);
  if (!Number.isFinite(target.getTime()) || !Number.isFinite(anchor.getTime())
    || target.toISOString().slice(0, 10) !== date || target < anchor) return false;
  const rule = recurrenceRule(gig.recurring_type);
  if (rule.end && (!Number.isFinite(parseDate(rule.end)) || target.getTime() > parseDate(rule.end))) return false;
  if (rule.kind === "week") return (target.getTime() - anchor.getTime()) % (7 * DAY * rule.interval) === 0;
  if (rule.kind === "month") {
    const months = monthDistance(anchor, target);
    return months % rule.interval === 0 && occurrenceDay(anchor.getTime(), rule, months / rule.interval) === target.getTime();
  }
  return date === gig.gig_date;
}

/** Retain only dates that match the series, including after recurrence edits. */
export function validExcludedDates(gigDate: string, recurringType: string, dates: string[]): string[] {
  if (!isRecurring(recurringType)) return [];
  const gig = {gig_date: gigDate, recurring_type: recurringType, start_time: null, end_time: null};
  return [...new Set(dates)].filter(date => isScheduledOccurrence(gig, date)).sort();
}

/** Tonight means an unexpired show dated today, or a live show crossing midnight. */
export function isTonightOccurrence(occurrence: GigOccurrence<ScheduledGig> | null | undefined, now = new Date()): boolean {
  return Boolean(occurrence && (occurrence.isPlaying || occurrence.occurrenceDate === easternDateKey(now)));
}
