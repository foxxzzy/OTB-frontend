// Typing moves without a free-text box: as the user types (on the chess
// keypad), the legal moves in the current position that match are offered,
// and a move is played as soon as what they typed can only mean that move.
//
// Matching ignores the decorations people leave out or add: check (+), mate
// (#), captures (x), "=" before a promotion piece, hyphens and annotations
// (!, ?), and accepts 0-0 for O-O. "ed5" and "exd5" both mean exd5.

import { Chess } from 'chess.js';

/** Strips everything but the letters/digits that identify a move. Case is kept: "B" is a bishop, "b" a file. */
export function normaliseMoveText(text: string): string {
  return text.replace(/0/g, 'O').replace(/x/g, '').replace(/[^A-Za-z1-8]/g, '');
}

const UCI = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;

export interface TypedMoveResult {
  /** Legal moves (SAN) that start with what was typed; shortest first. */
  candidates: string[];
  /** Set when the input can only mean one move: play it. */
  commit: string | null;
}

export function matchTypedMove(fen: string, input: string): TypedMoveResult {
  const typed = normaliseMoveText(input);
  if (!typed) return { candidates: [], commit: null };
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });

  // Coordinates ("e2e4", "e7e8q") are unambiguous.
  const uci = input.trim().match(UCI);
  if (uci) {
    const move = moves.find((m) => m.from === uci[1] && m.to === uci[2] && (m.promotion ?? undefined) === (uci[3] ?? m.promotion));
    if (move && (!move.promotion || uci[3])) return { candidates: [move.san], commit: move.san };
  }

  const candidates = moves
    .map((move) => move.san)
    .filter((san) => normaliseMoveText(san).startsWith(typed))
    .sort((a, b) => normaliseMoveText(a).length - normaliseMoveText(b).length || a.localeCompare(b));
  const exact = candidates.filter((san) => normaliseMoveText(san) === typed);
  // Play it once nothing else could still be meant.
  const commit = exact.length === 1 && candidates.length === 1 ? exact[0] : null;
  return { candidates, commit };
}

export interface ParsedMovetext {
  /** Legal moves in SAN, from the given position. */
  moves: string[];
  /** The first token that couldn't be played, if parsing stopped early. */
  stoppedAt: string | null;
}

/**
 * Reads pasted moves ("1. e4 e5 2. Nf3 Nc6", "e4 e5 Nf3", PGN movetext…)
 * from `fen`, stopping at the first one that isn't legal. Comments,
 * variations, move numbers, annotations and results are skipped.
 */
export function parseMovetext(fen: string, text: string): ParsedMovetext {
  const cleaned = text
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\$\d+/g, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .map((token) => token.replace(/^\d+\.+/, ''))
    .filter((token) => token && !/^(1-0|0-1|1\/2-1\/2|½-½|\*)$/.test(token));

  const chess = new Chess(fen);
  const moves: string[] = [];
  for (const token of tokens) {
    const san = readPastedMove(chess, token);
    if (!san) return { moves, stoppedAt: token };
    moves.push(chess.move(san).san);
  }
  return { moves, stoppedAt: null };
}

/** chess.js's permissive parser first, then our matcher for lower-case pieces ("nf3") and 0-0. */
function readPastedMove(chess: Chess, token: string): string | null {
  try {
    return new Chess(chess.fen()).move(token, { strict: false }).san;
  } catch {
    // Fall through.
  }
  const fen = chess.fen();
  const attempts = [token, token.charAt(0).toUpperCase() + token.slice(1)];
  for (const attempt of attempts) {
    const { commit } = matchTypedMove(fen, attempt);
    if (commit) return commit;
  }
  return null;
}
