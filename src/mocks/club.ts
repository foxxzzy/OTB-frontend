import type { Club, ClubMember, Fixture } from '@/features/club/clubTypes';

// Mock club data. Replace with the clubs API.

export const userClub: Club = {
  id: 'kingston',
  name: 'Kingston Chess Club',
  description: 'Surrey League Division 2 · 64 members · founded 1923',
  memberCount: 64,
  gamesThisMonth: 12,
};

/** Ordered by board. The members list shows a page of 8 of the 64. */
export const clubMembers: ClubMember[] = [
  { playerId: 'p2', name: 'Sophie Bennett', initials: 'SB', rating: 1911, note: 'Captain · board 1' },
  { playerId: 'p4', name: 'Priya Nair', initials: 'PN', rating: 1876, note: 'Board 2 · joined 2024' },
  { playerId: 'me', name: 'Alex Thompson', initials: 'AT', rating: 1842, note: 'You · board 3' },
  { playerId: 'p9', name: 'Aisha Rahman', initials: 'AR', rating: 1788, note: 'Board 4' },
  { playerId: 'p3', name: 'Marcus Chen', initials: 'MC', rating: 1758, note: 'Board 5' },
  { playerId: 'p10', name: 'Jonathan Reeve-Whitfield', initials: 'JR', rating: 1655, note: 'Board 6 · junior' },
  // No initials on file: renders the dashed placeholder avatar.
  { playerId: 'p6', name: 'S. Okonkwo-Wainwright', initials: null, rating: null, note: 'New member · unrated' },
  { playerId: 'p7', name: 'Ian Fraser', initials: 'IF', rating: 1704, note: 'Reserve' },
];

export const fixtures: Fixture[] = [
  {
    id: 'f1',
    competition: 'Surrey League Div 2',
    homeTeam: 'Kingston',
    awayTeam: 'Richmond',
    date: '2026-10-02',
    dayLabel: 'Thursday',
    startTime: '19:30',
    venue: 'Kingston Quaker Centre',
    venueShortName: 'Quaker Centre',
    venueArea: 'Fairfield East',
    isHome: true,
    yourBoard: 3,
    yourColour: 'white',
    timeControl: 'All moves in 75 min + 10 sec',
    teamNote: '8 boards · captain S. Bennett',
    lastMeeting: 'Richmond 4½–3½ Kingston',
  },
];

export const nextFixture = fixtures[0];

export function findFixture(fixtureId: string): Fixture | undefined {
  return fixtures.find((fixture) => fixture.id === fixtureId);
}
