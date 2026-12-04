import type { GameOutcome, GameResult, PieceColour } from './gameTypes';

export function getGameOutcome(game: { result: GameResult; colour: PieceColour }): GameOutcome {
  if (game.result === '1/2-1/2') return 'draw';
  const whiteWon = game.result === '1-0';
  return whiteWon === (game.colour === 'white') ? 'win' : 'loss';
}

/** The PGN result for an outcome seen from the owner's side. */
export function toGameResult(outcome: GameOutcome, colour: PieceColour): GameResult {
  if (outcome === 'draw') return '1/2-1/2';
  return (outcome === 'win') === (colour === 'white') ? '1-0' : '0-1';
}

export const OUTCOME_LABELS: Record<GameOutcome, string> = {
  win: 'Win',
  draw: 'Draw',
  loss: 'Loss',
};

/** Typographic score: "1–0", "0–1", "½–½". */
export function formatResult(result: GameResult): string {
  return result === '1/2-1/2' ? '½–½' : result.replace('-', '–');
}

/** "White wins", "Black wins", "drawn". */
export function describeResult(result: GameResult): string {
  if (result === '1-0') return 'White wins';
  if (result === '0-1') return 'Black wins';
  return 'drawn';
}

/** Full moves played: 81 half-moves → 41. */
export function getMoveCount(moves: string[]): number {
  return Math.ceil(moves.length / 2);
}
