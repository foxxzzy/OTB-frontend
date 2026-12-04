// Statistics derived from the user's own games. Nothing here is stored:
// every value is recalculated from `games` rows.

import { getGameOpening } from '@/features/openings/openingLookup';
import type { OpeningRecord, OpeningSide } from '@/features/openings/openingTypes';

import { getGameOutcome, getMoveCount } from './gameOutcome';
import type { Game, GameOutcome, PieceColour } from './gameTypes';

export interface GameRecord {
  games: number;
  wins: number;
  draws: number;
  losses: number;
}

type ScoredGame = Pick<Game, 'result' | 'colour'>;

export function summariseRecord(games: ScoredGame[]): GameRecord {
  const record: GameRecord = { games: games.length, wins: 0, draws: 0, losses: 0 };
  for (const game of games) {
    const outcome = getGameOutcome(game);
    if (outcome === 'win') record.wins += 1;
    else if (outcome === 'draw') record.draws += 1;
    else record.losses += 1;
  }
  return record;
}

/** Score as a percentage, a draw counting half; null when there are no games. */
export function getScorePercent(record: GameRecord): number | null {
  if (record.games === 0) return null;
  return Math.round(((record.wins + record.draws / 2) / record.games) * 100);
}

/** The last `count` outcomes, oldest first. `games` must be newest first. */
export function getRecentForm(games: ScoredGame[], count = 8): GameOutcome[] {
  return games.slice(0, count).map(getGameOutcome).reverse();
}

/** Games played in the same calendar month as `today` (ISO date). */
export function getMonthRecord(games: Pick<Game, 'result' | 'colour' | 'playedOn'>[], today: string): GameRecord {
  const month = today.slice(0, 7);
  return summariseRecord(games.filter((game) => game.playedOn.startsWith(month)));
}

export function getColourRecords(games: ScoredGame[]): Record<PieceColour, GameRecord> {
  return {
    white: summariseRecord(games.filter((game) => game.colour === 'white')),
    black: summariseRecord(games.filter((game) => game.colour === 'black')),
  };
}

/** Average length in full moves of games with recorded moves; null if none. */
export function getAverageGameLength(games: Pick<Game, 'moves'>[]): number | null {
  const withMoves = games.filter((game) => game.moves.length > 0);
  if (withMoves.length === 0) return null;
  const total = withMoves.reduce((sum, game) => sum + getMoveCount(game.moves), 0);
  return Math.round(total / withMoves.length);
}

/**
 * Results grouped by opening family (from the local ECO dataset) and by the
 * owner's colour, most played first. Games with no identifiable opening are
 * left out.
 */
export function getOpeningRecords(games: Pick<Game, 'result' | 'colour' | 'eco' | 'moves'>[]): OpeningRecord[] {
  const groups = new Map<string, OpeningRecord>();
  for (const game of games) {
    if(!game.moves.length)continue;
    const opening = getGameOpening(game);
    if (!opening) continue;
    const side: OpeningSide = game.colour;
    const key = `${side}:${opening.name}`;
    const record = groups.get(key) ?? { name: opening.name, side, wins: 0, draws: 0, losses: 0 };
    record.ecoCodes=[...new Set([...(record.ecoCodes ?? []),opening.eco])].sort();
    const outcome = getGameOutcome(game);
    if (outcome === 'win') record.wins += 1;
    else if (outcome === 'draw') record.draws += 1;
    else record.losses += 1;
    groups.set(key, record);
  }
  return [...groups.values()].sort(
    (a, b) => b.wins + b.draws + b.losses - (a.wins + a.draws + a.losses) || a.name.localeCompare(b.name),
  );
}

export interface Tendency {
  label: string;
  value: string;
}

/**
 * What an opponent tends to play, from the user's games against them: their
 * most common opening families by colour, and the average game length.
 */
export function getOpponentTendencies(games: Pick<Game, 'colour' | 'eco' | 'moves'>[]): Tendency[] {
  const counts = new Map<string, number>();
  for (const game of games) {
    if(!game.moves.length)continue;
    const opening = getGameOpening(game);
    if (!opening) continue;
    const theirColour = game.colour === 'white' ? 'Black' : 'White';
    const label = `${opening.name} as ${theirColour}`;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const tendencies = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([label, count]) => ({ label, value: `${count} ${count === 1 ? 'game' : 'games'}` }));

  const averageLength = getAverageGameLength(games);
  if (averageLength !== null) tendencies.push({ label: 'Average game length', value: `${averageLength} moves` });
  return tendencies;
}
