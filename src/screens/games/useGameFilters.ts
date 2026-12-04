import { useMemo, useState } from 'react';

import { countSheetFilters, DEFAULT_GAME_FILTERS, filterGames, type GameFilters } from '@/features/games/filterGames';
import type { Game } from '@/features/games/gameTypes';

// Local filter state for the Games screen and the list it produces.
export function useGameFilters(games: Game[]) {
  const [filters, setFilters] = useState<GameFilters>(DEFAULT_GAME_FILTERS);

  const filteredGames = useMemo(() => filterGames(games, filters), [games, filters]);

  return {
    filters,
    filteredGames,
    activeSheetFilterCount: countSheetFilters(filters),
    updateFilters: (changes: Partial<GameFilters>) => setFilters((current) => ({ ...current, ...changes })),
    clearFilters: () => setFilters(DEFAULT_GAME_FILTERS),
  };
}
