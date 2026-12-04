import type { LeagueFixture } from '@/features/club/fixtureTypes';
import type { UpcomingTournament } from '@/features/tournaments/tournamentTypes';
import { upcomingItems } from './upcomingItems';

const now = Date.parse('2026-10-31T12:00:00Z');
const fixture = { id: 'match', starts_at: '2026-11-05T19:30:00Z', status: 'scheduled', selection: { response: 'confirmed' } } as LeagueFixture;
const event = { tournament: { id: 'event', startsAt: '2026-11-01T10:00:00Z' }, plan: { saved: true, going: false } } as UpcomingTournament;
test('merges fixtures and events by actual timestamp, including timezone offsets, without duplicate rows', () => {
  const earlier = { ...event, tournament: { ...event.tournament, id: 'earlier', startsAt: '2026-11-01T10:30:00+01:00' } };
  expect(upcomingItems([fixture, fixture], [event, earlier, event], now).map(i => i.key)).toEqual(['event:earlier', 'event:event', 'fixture:match']);
});
test('declined, pending, cancelled and past fixtures do not reappear in Upcoming', () => {
  const fixtures = [fixture, { ...fixture, id: 'declined', selection: { response: 'declined' } },
    { ...fixture, id: 'awaiting', selection: { response: 'awaiting' } }, { ...fixture, id: 'cancelled', status: 'cancelled' },
    { ...fixture, id: 'past', starts_at: '2026-10-30T19:30:00Z' }];
  expect(upcomingItems(fixtures as LeagueFixture[], [], now).map(i => i.key)).toEqual(['fixture:match']);
});
test('volunteered open fixtures remain visible, but unavailable/unanswered invitations do not', () => {
  const open = { ...fixture, selection: null, selection_mode: 'open', availability: { response: 'available' } } as LeagueFixture;
  expect(upcomingItems([open], [], now)).toHaveLength(1);
  expect(upcomingItems([{ ...open, availability: null }, { ...open, availability: { response: 'unavailable' } } as LeagueFixture], [], now)).toEqual([]);
});
test('past, running, invalid and cancelled events are excluded from the same complete list', () => {
  const events = [event, { ...event, tournament: { ...event.tournament, id: 'running', startsAt: '2026-10-31T11:00:00Z' } },
    { ...event, tournament: { ...event.tournament, id: 'cancelled', cancelled: true } },
    { ...event, tournament: { ...event.tournament, id: 'invalid', startsAt: 'invalid' } }];
  expect(upcomingItems([], events, now).map(i => i.key)).toEqual(['event:event']);
});
test('live fixtures and events remain visible until the end, including overnight events',()=>{
 const liveFixture={...fixture,starts_at:'2026-10-31T11:00:00Z',duration_minutes:60};
 const live={...event,tournament:{...event.tournament,startsAt:'2026-10-30T19:00:00Z',endsAt:'2026-10-31T13:00:00Z'}};
 expect(upcomingItems([liveFixture],[live],now-1).map(i=>i.key)).toEqual(['event:event','fixture:match']);
 expect(upcomingItems([liveFixture],[live],now).map(i=>i.key)).toEqual(['event:event']);
 expect(upcomingItems([liveFixture],[live],Date.parse(live.tournament.endsAt))).toEqual([]);
});
