import { addCalendarMonths, getEcfMembershipState, getEventMembershipWarning, ukCalendarDate } from './index';

test('membership states use exact calendar-month thresholds and an inclusive expiry day', () => {
  const today = '2026-10-30';
  expect(getEcfMembershipState('2027-01-30', today)).toBe('active');
  expect(getEcfMembershipState('2027-01-29', today)).toBe('expiring');
  expect(getEcfMembershipState('2026-12-11', today)).toBe('expiring');
  expect(getEcfMembershipState('2026-12-10', today)).toBe('urgent');
  expect(getEcfMembershipState('2026-11-30', today)).toBe('urgent');
  expect(getEcfMembershipState(today, today)).toBe('urgent');
  expect(getEcfMembershipState('2026-10-29', today)).toBe('expired');
  expect(getEcfMembershipState(null, today)).toBe('unknown');
  expect(getEcfMembershipState('2026-02-30', today)).toBe('unknown');
});

test('calendar-month cutoffs clamp month ends correctly, including leap years', () => {
  expect(addCalendarMonths('2026-01-31', 1)).toBe('2026-02-28');
  expect(addCalendarMonths('2024-01-31', 1)).toBe('2024-02-29');
  expect(addCalendarMonths('2026-11-30', 3)).toBe('2027-02-28');
});

test('event warnings compare the UK start day, not just the member’s status today', () => {
  const now = Date.parse('2026-07-01T12:00:00Z');
  expect(ukCalendarDate(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
  expect(getEventMembershipWarning('2026-06-30', '2026-08-01T09:00:00Z', now)).toBe('expired');
  expect(getEventMembershipWarning('2026-10-31', '2026-11-01T09:00:00Z', now)).toBe('expires_before_event');
  expect(getEventMembershipWarning('2026-07-01', '2026-07-01T23:30:00Z', now)).toBe('expires_before_event');
  expect(getEventMembershipWarning('2026-08-01', '2026-08-01T22:00:00Z', now)).toBeNull();
  expect(getEventMembershipWarning(null, '2026-08-01T09:00:00Z', now)).toBe('unknown');
});
