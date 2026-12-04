/** Shared calendar rules for profile, club review and event attendance. */
export type EcfMembership = { dueDate: string | null; category: string | null; checkedAt: string | null };
export const ECF_MEMBERSHIP_FRESH_MS = 24 * 60 * 60_000;
export function isEcfMembershipStale(checkedAt: string | null | undefined, now = Date.now()): boolean {
  const checked = checkedAt ? Date.parse(checkedAt) : NaN;
  return !Number.isFinite(checked) || checked > now || now - checked >= ECF_MEMBERSHIP_FRESH_MS;
}
export type EcfMembershipState = 'active' | 'expiring' | 'urgent' | 'expired' | 'unknown';
export type EcfEventMembershipWarning = 'expired' | 'expires_before_event' | 'unknown' | null;
export const ECF_MEMBERSHIP_RENEWAL_URL = 'https://ecf.justgo.com/';
const ukDateFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' });

export function ukCalendarDate(instant: Date | number = Date.now()): string {
  const parts = ukDateFormat.formatToParts(instant);
  const part = (name: Intl.DateTimeFormatPartTypes) => parts.find(value => value.type === name)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function isMembershipDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function addCalendarMonths(date: string, months: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  const day = value.getUTCDate();
  value.setUTCDate(1);
  value.setUTCMonth(value.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0)).getUTCDate();
  value.setUTCDate(Math.min(day, lastDay));
  return value.toISOString().slice(0, 10);
}

/** Six weeks gives members time to renew before their next event. */
export function membershipUrgentCutoff(today: string): string {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 42);
  return date.toISOString().slice(0, 10);
}

/** ECF due dates are treated as valid through that UK calendar day. */
export function getEcfMembershipState(dueDate: unknown, today = ukCalendarDate()): EcfMembershipState {
  if (!isMembershipDate(dueDate) || !isMembershipDate(today)) return 'unknown';
  if (dueDate < today) return 'expired';
  if (dueDate < membershipUrgentCutoff(today)) return 'urgent';
  if (dueDate < addCalendarMonths(today, 3)) return 'expiring';
  return 'active';
}

export function getEventMembershipWarning(dueDate: unknown, startsAt: string, now = Date.now()): EcfEventMembershipWarning {
  if (!isMembershipDate(dueDate)) return 'unknown';
  if (dueDate < ukCalendarDate(now)) return 'expired';
  const start = new Date(startsAt);
  if (!Number.isFinite(start.getTime())) return 'unknown';
  return dueDate < ukCalendarDate(start) ? 'expires_before_event' : null;
}
