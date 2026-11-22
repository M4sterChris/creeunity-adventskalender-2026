// Shared server policy; contains no participant data or puzzle solutions.
export const MAX_ATTEMPTS = 5;
export const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
export const PARTICIPANT_DELETE_AT = Date.parse('2027-02-01T00:00:00+01:00');

const BERLIN_DATE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
const BERLIN_HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' });

/** One account-wide budget per Berlin civil day, including 23/25-hour DST days. */
export function dailyAttemptWindow(now) {
  if (!Number.isFinite(now)) throw new Error('Invalid attempt timestamp');
  const date = Object.fromEntries(BERLIN_DATE.formatToParts(now).filter(part => ['year', 'month', 'day'].includes(part.type)).map(part => [part.type, part.value]));
  const nextUtcMidnight = Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day) + 1);
  const berlinHour = Number(BERLIN_HOUR.format(nextUtcMidnight));
  return { dateKey: `${date.year}-${date.month}-${date.day}`, resetAt: nextUtcMidnight - berlinHour * 60 * 60 * 1000 };
}
