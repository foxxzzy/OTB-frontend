import { formatOpeningName, getGameOpening } from '@/features/openings/openingLookup';

import { getGameOutcome } from './gameOutcome';
import type { Game, GameOutcome, PieceColour } from './gameTypes';

export interface GameFilters {
  outcome: GameOutcome | 'all';
  colour: PieceColour | 'any';
  /** Opening family name from the local ECO dataset (see openingLookup.ts), or 'any'. */
  openingFamily: string | 'any';
  query: string;
}

export const DEFAULT_GAME_FILTERS: GameFilters = {
  outcome: 'all',
  colour: 'any',
  openingFamily: 'any',
  query: '',
};

// Filters the loaded list on the device. A user's library is small enough
// for this; move the filters into the query if libraries grow large.
export function filterGames(games: Game[], filters: GameFilters): Game[] {
  const query = filters.query.trim().toLowerCase();

  return games.filter((game) => {
    if (filters.outcome !== 'all' && getGameOutcome(game) !== filters.outcome) return false;
    if (filters.colour !== 'any' && game.colour !== filters.colour) return false;
    const opening = getGameOpening(game);
    if (filters.openingFamily !== 'any' && opening?.name !== filters.openingFamily) return false;

    if (query) {
      const haystack = [game.opponent.name, game.opponentUsername, game.eventName, opening?.eco ?? game.eco, opening && formatOpeningName(opening)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/** Number of filters set in the filter sheet (the outcome segment is shown separately). */
export function countSheetFilters(filters: GameFilters): number {
  return (filters.colour !== 'any' ? 1 : 0) + (filters.openingFamily !== 'any' ? 1 : 0);
}
