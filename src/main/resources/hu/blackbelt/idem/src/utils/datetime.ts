/**
 * Parses a 'YYYY-MM-DD' string into a Date object at local midnight.
 *
 * A date is a calendar day without a time zone. UIs hold it as local midnight, because date pickers and formatters use
 * the local time zone, so literals have to be the same to be comparable. `new Date('2023-10-25')` is UTC midnight, which
 * is the previous day in time zones with a negative UTC offset.
 */
export function parseLocalDate(isoDate: string): Date {
  // Local time by the ECMAScript standard, because it contains time without an offset
  return new Date(`${isoDate}T00:00:00`);
}

/** Start of the calendar day of the given point in time in the local time zone. */
export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Whether the value is a calendar day. Compared with the start of day, because it is not 00:00 if DST starts at midnight. */
export function isLocalDay(date: Date): boolean {
  return date.getTime() === startOfLocalDay(date).getTime();
}
