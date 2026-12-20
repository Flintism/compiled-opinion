// The calculator's model. Shared by the client component and the static example table, so both always agree.
export const FREE_PER_SESSION = 6; // our own measurement of the Free energy maximum, 19 Nov 2026
export const PATTERNS: Record<number, number[]> = { 1: [6], 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const fmt = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const daysFor = (perWeek: number) => PATTERNS[perWeek] ?? PATTERNS[5];
export const whole = (v: string | null, lo: number, hi: number, fallback: number) => {
  const n = Math.round(parseFloat(v ?? ''));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};
export const noon = (d: Date) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };

/** The date of the `studyDays`-th study day, counting today when it is one. */
export function finishDate(studyDays: number, perWeek: number, today: Date) {
  const days = daysFor(perWeek);
  const d = noon(today);
  let left = studyDays;
  for (let guard = 0; left > 0 && guard < 4000; guard++) {
    if (days.includes(d.getDay()) && --left === 0) break;
    d.setDate(d.getDate() + 1);
  }
  return d;
}

const daysBetween = (a: Date, b: Date) => Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));

/** One energy per lesson page; Free is capped at 6 a sitting, Plus is not. */
export function estimate(lessons: number, perWeek: number, pace: number, today: Date) {
  const freeStudy = Math.ceil(lessons / Math.min(pace, FREE_PER_SESSION));
  const plusStudy = Math.ceil(lessons / pace);
  const start = noon(today);
  const freeEnd = finishDate(freeStudy, perWeek, start);
  const plusEnd = finishDate(plusStudy, perWeek, start);
  const freeSpan = daysBetween(start, freeEnd) + 1;
  const plusSpan = daysBetween(start, plusEnd) + 1;
  return { freeStudy, plusStudy, freeEnd, plusEnd, freeSpan, plusSpan, saved: freeSpan - plusSpan, months: Math.max(1, Math.ceil(plusSpan / 30.4)) };
}
