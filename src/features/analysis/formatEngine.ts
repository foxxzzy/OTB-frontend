import type { EngineEvaluation } from './engine';
import { formatEvaluation } from './formatEvaluation';

/** Pawns from White's point of view for the evaluation bar; mates pin to the ends. */
export function toBarEvaluation(evaluation: EngineEvaluation): number {
  if (evaluation.mate !== null) {
    if (evaluation.mate !== 0) return evaluation.mate > 0 ? 10 : -10;
    // Mate 0: the side to move is mated.
    return evaluation.fen.split(' ')[1] === 'w' ? -10 : 10;
  }
  return (evaluation.scoreCp ?? 0) / 100;
}

/** "+0.6", "−1.25", "#3" (White mates), "#−2" (Black mates), "Checkmate". */
export function formatScore(evaluation: EngineEvaluation): string {
  if (evaluation.mate === 0) return 'Checkmate';
  if (evaluation.mate !== null) return evaluation.mate > 0 ? `#${evaluation.mate}` : `#−${-evaluation.mate}`;
  return formatEvaluation((evaluation.scoreCp ?? 0) / 100);
}

/** Numbers a SAN line from the position it starts in: "12. Nf3 Nc6 13. Bb5" or "12… Nc6 13. Bb5". */
export function formatLine(fen: string, moves: readonly string[]): string {
  const [, side, , , , fullmove] = fen.split(' ');
  let moveNumber = Number(fullmove) || 1;
  let whiteToMove = side !== 'b';
  const parts: string[] = [];
  for (const [index, move] of moves.entries()) {
    if (whiteToMove) parts.push(`${moveNumber}. ${move}`);
    else parts.push(index === 0 ? `${moveNumber}… ${move}` : move);
    if (!whiteToMove) moveNumber += 1;
    whiteToMove = !whiteToMove;
  }
  return parts.join(' ');
}
