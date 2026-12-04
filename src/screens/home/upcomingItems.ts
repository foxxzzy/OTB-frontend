import type { LeagueFixture } from '@/features/club/fixtureTypes';
import type { UpcomingTournament } from '@/features/tournaments/tournamentTypes';
import {isPersonalFixtureUpcoming,personalFixtureState} from '@/features/club/fixtureWorkflow';
import {isUpcomingTournament} from '@/features/tournaments/filterTournaments';

export type UpcomingItem =
  | { key: string; time: number; kind: 'fixture'; fixture: LeagueFixture }
  | { key: string; time: number; kind: 'event'; event: UpcomingTournament };

/** The same complete, chronological schedule powers the Home preview and full list. */
export function upcomingItems(fixtures: LeagueFixture[], events: UpcomingTournament[], now = Date.now()): UpcomingItem[] {
  const items = new Map<string, UpcomingItem>();
  for (const fixture of fixtures) {
    const time = Date.parse(fixture.starts_at ?? '');
    const attending = ['confirmed','available','conditional','provisional'].includes(personalFixtureState(fixture,now));
    if (attending && isPersonalFixtureUpcoming(fixture,now)) {
      const key = `fixture:${fixture.id}`;
      items.set(key, { key, time, kind: 'fixture', fixture });
    }
  }
  for (const event of events) {
    const time = Date.parse(event.tournament.startsAt);
    if (!event.tournament.cancelled && !event.tournament.skipped && !event.tournament.seriesSuspended && isUpcomingTournament(event.tournament,new Date(now))) {
      const key = `event:${event.tournament.id}`;
      items.set(key, { key, time, kind: 'event', event });
    }
  }
  return [...items.values()].sort((a, b) => a.time - b.time || a.key.localeCompare(b.key));
}
