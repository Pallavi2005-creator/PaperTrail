/**
 * Working days are Monday to Friday. Public holidays are ignored, as the brief says.
 *
 * Dates here are plain 'YYYY-MM-DD' strings. They have no time or time zone, so a due
 * date cannot shift by a day depending on where the server runs. They also sort
 * correctly, so two dates can be compared with < and >.
 */
export type IsoDate = string;

export function toIsoDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function fromIsoDate(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

function isWorkingDay(date: Date): boolean {
  const day = date.getUTCDay();
  return day !== 0 && day !== 6; // 0 is Sunday, 6 is Saturday
}

/** Day 1 is the first working day after `start`, even if `start` is on a weekend. */
export function addWorkingDays(start: IsoDate, count: number): IsoDate {
  const date = fromIsoDate(start);
  let remaining = count;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (isWorkingDay(date)) remaining -= 1;
  }
  return toIsoDate(date);
}

/** Counts the working days after `start`, up to and including `end`. Zero if `end` is not later. */
export function countWorkingDays(start: IsoDate, end: IsoDate): number {
  const date = fromIsoDate(start);
  const last = fromIsoDate(end);
  let count = 0;
  while (date < last) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (isWorkingDay(date)) count += 1;
  }
  return count;
}
