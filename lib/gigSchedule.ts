/** Gig dates and times are venue-local Eastern Time, independent of the viewer. */
export const GIG_TIME_ZONE = "America/New_York";
const DAY = 86_400_000;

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
    const recurrence = (gig.recurring_type || "").trim().toLowerCase();
    const weekly = recurrence.includes("week");
    const monthly = recurrence.includes("month");
    const original = new Date(anchor);
    const reference = new Date(earliest);
    let index = weekly ? Math.max(0, Math.floor((earliest - anchor) / (7 * DAY)))
      : monthly ? Math.max(0, (reference.getUTCFullYear() - original.getUTCFullYear()) * 12
        + reference.getUTCMonth() - original.getUTCMonth()) : 0;
    let added = 0;
    const excluded = new Set(gig.excluded_dates ?? []);
    // At most the previous occurrence can have expired; allow an extra step.
    for (let attempts = 0; attempts < countPerGig + 3 + excluded.size; attempts++, index++) {
      let day = anchor;
      if (weekly) day += index * 7 * DAY;
      if (monthly) {
        const month = original.getUTCMonth() + index;
        const lastDay = new Date(Date.UTC(original.getUTCFullYear(), month + 1, 0)).getUTCDate();
        day = Date.UTC(original.getUTCFullYear(), month, Math.min(original.getUTCDate(), lastDay));
      }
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
      if ((!weekly && !monthly) || added >= countPerGig) break;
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
  const recurrence = (gig.recurring_type || "").trim().toLowerCase();
  if (recurrence.includes("week")) return (target.getTime() - anchor.getTime()) % (7 * DAY) === 0;
  if (recurrence.includes("month")) {
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    return target.getUTCDate() === Math.min(anchor.getUTCDate(), lastDay);
  }
  return date === gig.gig_date;
}

/** Retain only dates that match the series, including after recurrence edits. */
export function validExcludedDates(gigDate: string, recurringType: string, dates: string[]): string[] {
  if (!/week|month/i.test(recurringType)) return [];
  const gig = {gig_date: gigDate, recurring_type: recurringType, start_time: null, end_time: null};
  return [...new Set(dates)].filter(date => isScheduledOccurrence(gig, date)).sort();
}

/** Tonight means an unexpired show dated today, or a live show crossing midnight. */
export function isTonightOccurrence(occurrence: GigOccurrence<ScheduledGig> | null | undefined, now = new Date()): boolean {
  return Boolean(occurrence && (occurrence.isPlaying || occurrence.occurrenceDate === easternDateKey(now)));
}
