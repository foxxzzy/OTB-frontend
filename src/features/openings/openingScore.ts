import type { OpeningRecord } from './openingTypes';

export function getGamesPlayed(record: OpeningRecord): number {
  return record.wins + record.draws + record.losses;
}

/** Score as a percentage (a draw counts half), rounded. */
export function getScorePercent(record: OpeningRecord): number {
  const games = getGamesPlayed(record);
  if (games === 0) return 0;
  return Math.round(((record.wins + record.draws / 2) / games) * 100);
}
