import { Chess } from 'chess.js';

import { matchTypedMove, normaliseMoveText, parseMovetext } from './moveTyping';

const START = new Chess().fen();
const fenAfter = (moves: string[]) => {
  const chess = new Chess();
  moves.forEach((move) => chess.move(move));
  return chess.fen();
};

describe('normaliseMoveText', () => {
  it('drops decorations but keeps case', () => {
    expect(normaliseMoveText('exd5+')).toBe('ed5');
    expect(normaliseMoveText('0-0-0')).toBe('OOO');
    expect(normaliseMoveText('e8=Q#')).toBe('e8Q');
    expect(normaliseMoveText('Bb5!?')).toBe('Bb5');
  });
});

describe('matchTypedMove', () => {
  it('offers legal moves that start with the input', () => {
    expect(matchTypedMove(START, 'N').candidates).toEqual(['Na3', 'Nc3', 'Nf3', 'Nh3']);
    expect(matchTypedMove(START, 'N').commit).toBeNull();
  });

  it('plays a move once it can only mean one thing', () => {
    expect(matchTypedMove(START, 'Nf3')).toEqual({ candidates: ['Nf3'], commit: 'Nf3' });
    expect(matchTypedMove(START, 'e4').commit).toBe('e4');
  });

  it('waits while a pawn move could still be longer', () => {
    // After 1. e4 d5, "e" could be e5 or exd5.
    const fen = fenAfter(['e4', 'd5']);
    expect(matchTypedMove(fen, 'e').candidates).toEqual(['e5', 'exd5']);
    expect(matchTypedMove(fen, 'ed5').commit).toBe('exd5');
    expect(matchTypedMove(fen, 'exd5').commit).toBe('exd5');
  });

  it('keeps bishops and the b-file apart', () => {
    const fen = fenAfter(['e4', 'e5', 'b3', 'a6']);
    expect(matchTypedMove(fen, 'B').candidates.every((san) => san.startsWith('B'))).toBe(true);
    expect(matchTypedMove(fen, 'b4').commit).toBe('b4');
  });

  it('shows disambiguated rook moves', () => {
    // Both rooks can reach d1, so the move is Rad1 or Rhd1, never plain Rd1.
    const fen = '4k3/8/8/8/8/4K3/8/R6R w - - 0 1';
    expect(matchTypedMove(fen, 'Rd1').candidates).toEqual([]);
    expect(matchTypedMove(fen, 'R').candidates).toContain('Rad1');
    expect(matchTypedMove(fen, 'Ra').candidates).toContain('Rad1');
  });

  it('accepts castling with O or 0', () => {
    const fen = '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1';
    expect(matchTypedMove(fen, 'O-O').candidates).toEqual(['O-O', 'O-O-O']);
    expect(matchTypedMove(fen, '0-0-0').commit).toBe('O-O-O');
  });

  it('offers every promotion piece', () => {
    const fen = '8/4P3/8/8/8/8/k7/7K w - - 0 1';
    expect(matchTypedMove(fen, 'e8').candidates).toEqual(['e8=B', 'e8=N', 'e8=Q', 'e8=R']);
    expect(matchTypedMove(fen, 'e8=N').commit).toBe('e8=N');
  });

  it('accepts coordinates', () => {
    expect(matchTypedMove(START, 'g1f3').commit).toBe('Nf3');
  });

  it('offers nothing for impossible input', () => {
    expect(matchTypedMove(START, 'Qh5')).toEqual({ candidates: [], commit: null });
  });
});

describe('parseMovetext', () => {
  it('reads numbered movetext and skips comments, variations and results', () => {
    expect(parseMovetext(START, '1. e4 {good} e5 (1... c5) 2. Nf3 $1 Nc6 3.Bb5 1-0')).toEqual({
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
      stoppedAt: null,
    });
  });

  it('is forgiving about notation', () => {
    expect(parseMovetext(START, 'e4 e5 nf3 Nc6 0-0').stoppedAt).toBe('0-0');
    expect(parseMovetext(START, 'e2e4 e7e5').moves).toEqual(['e4', 'e5']);
  });

  it('stops at the first illegal move', () => {
    expect(parseMovetext(START, '1. e4 e5 2. Ke3')).toEqual({ moves: ['e4', 'e5'], stoppedAt: 'Ke3' });
  });

  it('continues from a given position', () => {
    expect(parseMovetext(fenAfter(['e4']), 'e5 Nf3').moves).toEqual(['e5', 'Nf3']);
  });
});
