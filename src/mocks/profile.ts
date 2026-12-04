// MOCK-ONLY: event results, pending an events integration.
// Game records and form are derived from real games (features/games/gameStats.ts).

export interface EventResult {
  name: string;
  dates: string;
  score: string;
  placing: string;
}

export const eventHistory: EventResult[] = [
  { name: 'Guildford Open 2026', dates: '22–24 August', score: '3½/5', placing: '34th of 86' },
  { name: 'Kent & East Sussex Congress', dates: '24–26 July', score: '2½/5', placing: '41st of 60' },
  { name: 'Kingston Club Championship', dates: 'Ongoing', score: '4/6', placing: '2nd' },
];
