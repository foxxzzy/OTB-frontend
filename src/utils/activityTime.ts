/** Display eligibility only; replying/booking deadlines remain separate. */
export function isUpcomingOrLive(activity: {
  startsAt: string; endsAt?: string | null; allDay?: boolean; timezone?: string;
}, now = Date.now()): boolean {
  const start = Date.parse(activity.startsAt);
  if (!Number.isFinite(start)) return false;
  const end = Date.parse(activity.endsAt ?? '');
  if (Number.isFinite(end) && end > start) return end > now;
  if (activity.allDay) return calendarDay(start, activity.timezone) >= calendarDay(now, activity.timezone);
  // Old timed records without an end cannot establish that they are still live.
  return start > now;
}

export function calendarDay(instant: number, timezone = 'Europe/London'): string {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat('en-GB', {timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant); }
  catch { parts = new Intl.DateTimeFormat('en-GB', {timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant); }
  const part = (name: string) => parts.find(p => p.type === name)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
