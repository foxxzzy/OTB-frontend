// Date formatting for ISO calendar dates (`YYYY-MM-DD`). Dates are parsed as
// local calendar days so a game played on the 27th never shows as the 26th.

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseIsoDate(isoDate: string): { year: number; month: number; day: number } {
  const [year, month, day] = isoDate.split('-').map(Number);
  return { year, month: month - 1, day };
}

/** "27 Sep 2026" */
export function formatShortDate(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${day} ${MONTHS_SHORT[month]} ${year}`;
}

/** "27 September 2026" */
export function formatLongDate(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${day} ${MONTHS_LONG[month]} ${year}`;
}

/** { month: "OCT", day: "11" } for calendar badges. */
export function formatCalendarBadge(isoDate: string): { month: string; day: string } {
  const { month, day } = parseIsoDate(isoDate);
  return { month: MONTHS_SHORT[month].toUpperCase(), day: String(day) };
}

/** Today's date as `YYYY-MM-DD` in the device's time zone. */
export function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** True for a real calendar date written as `YYYY-MM-DD`. */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { year, month, day } = parseIsoDate(value);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Today", "Yesterday", a weekday within the last week, otherwise "27 Sep 2026". */
export function formatRecentDay(isoDate: string, today: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const date = new Date(year, month, day);
  const todayParts = parseIsoDate(today);
  const daysAgo = Math.round((new Date(todayParts.year, todayParts.month, todayParts.day).getTime() - date.getTime()) / 86_400_000);
  if (daysAgo === 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo > 1 && daysAgo < 7) return WEEKDAYS[date.getDay()];
  return formatShortDate(isoDate);
}
