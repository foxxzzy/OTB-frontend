import { clubDateInput, parseClubDate, isUpcomingClubEvent } from './clubEventDates';

test('club event dates use UK local times in winter and summer', () => {
  expect(parseClubDate('2026-11-10 19:30')).toBe('2026-11-10T19:30:00.000Z');
  expect(parseClubDate('2026-07-10 19:30')).toBe('2026-07-10T18:30:00.000Z');
  expect(clubDateInput('2026-07-10T18:30:00Z')).toBe('2026-07-10 19:30');
  expect(() => parseClubDate('2026-02-30 19:30')).toThrow();
  expect(() => parseClubDate('2026-03-29 01:30')).toThrow();
  expect(() => parseClubDate('10/11/2026')).toThrow();
});

test('club upcoming previews keep live events and exclude finished or cancelled events', () => {
  const now = new Date('2026-07-10T12:00:00Z');
  const event = { starts_at: '2026-07-09T19:00:00Z', ends_at: '2026-07-11T19:00:00Z', club_status: 'published' };
  expect(isUpcomingClubEvent(event, now)).toBe(true);
  expect(isUpcomingClubEvent({...event,ends_at:now.toISOString()},now)).toBe(false);
  expect(isUpcomingClubEvent({ ...event, ends_at: '2026-07-10T11:00:00Z' }, now)).toBe(false);
  expect(isUpcomingClubEvent({ ...event, club_status: 'cancelled' }, now)).toBe(false);
  expect(isUpcomingClubEvent({ ...event, starts_at: '2026-07-09T23:30:00Z', ends_at: null }, now)).toBe(false);
  expect(isUpcomingClubEvent({...event,starts_at:'2026-07-10T18:30:00Z'},now)).toBe(true);
});
