import type { Game } from '@/features/games/gameTypes';
import type { Player } from '@/features/players/playerTypes';

// MOCK-ONLY: recent games from club-mates shown on the Club tab, which stays
// mocked until the multi-club membership model exists. The user's own games
// come from Supabase (features/games/gameRepository.ts).

function clubMate(id: string, name: string): Player {
  return { id, name, ecfCode: null, fideId: null, createdBy: null };
}

function clubGame(
  id: string,
  opponent: Player,
  details: Pick<Game, 'colour' | 'result' | 'playedOn' | 'eventName' | 'round' | 'eco' | 'opponentRating'>,
): Game {
  return {
    id,
    opponent,
    opponentUsername: null,
    eventId: null,
    timeControl: '90+30',
    ratingSystem: 'ECF',
    playerRating: null,
    moves: [],
    scanId: null,
    scoresheetPageCount: 0,
    ...details,
  };
}

export const recentClubGames: Game[] = [
  clubGame('club-g1', clubMate('club-p1', 'Daniel Kovács'), {
    colour: 'white',
    result: '1-0',
    playedOn: '2026-09-27',
    eventName: 'Surrey County Chess League',
    round: 'Division 2 · Round 4',
    eco: 'B90',
    opponentRating: 1796,
  }),
  clubGame('club-g2', clubMate('club-p2', 'Sophie Bennett'), {
    colour: 'black',
    result: '1/2-1/2',
    playedOn: '2026-09-13',
    eventName: 'Surrey County Chess League',
    round: 'Division 2 · Round 3',
    eco: 'D37',
    opponentRating: 1911,
  }),
  clubGame('club-g3', clubMate('club-p3', 'Marcus Chen'), {
    colour: 'white',
    result: '1-0',
    playedOn: '2026-09-04',
    eventName: 'Kingston Club Championship',
    round: 'Round 2',
    eco: 'A29',
    opponentRating: 1758,
  }),
];
