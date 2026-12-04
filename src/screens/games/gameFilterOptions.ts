import type { SegmentOption } from '@/components/ui/SegmentedControl';
import type { GameFilters } from '@/features/games/filterGames';
import type { Game } from '@/features/games/gameTypes';
import { getGameOpening } from '@/features/openings/openingLookup';

export const OUTCOME_OPTIONS: SegmentOption<GameFilters['outcome']>[] = [
  { value: 'all', label: 'All' },
  { value: 'win', label: 'Wins' },
  { value: 'draw', label: 'Draws' },
  { value: 'loss', label: 'Losses' },
];

export const COLOUR_OPTIONS: SegmentOption<GameFilters['colour']>[] = [
  { value: 'any', label: 'Any' },
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
];

const MAX_OPENING_OPTIONS = 5;

/** The opening families that appear in the user's games, most played first. */
export function getOpeningOptions(games: Pick<Game, 'moves' | 'eco'>[]): SegmentOption<GameFilters['openingFamily']>[] {
  const counts = new Map<string, number>();
  for (const game of games) {
    const name = getGameOpening(game)?.name;
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const families = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_OPENING_OPTIONS)
    .map(([name]) => ({ value: name, label: name }));
  return [{ value: 'any', label: 'Any' }, ...families];
}
