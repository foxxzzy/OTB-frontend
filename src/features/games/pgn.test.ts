import { readPgnForGame } from './pgn';

const SICILIAN = `[Event "Surrey League"]
[Result "1-0"]
[ECO "b33"]

1. e4 {best by test} c5 (1... e5 2. Nf3) 2. Nf3 $1 Nc6 3. d4 cxd4 1-0`;

describe('readPgnForGame', () => {
  it('reads the mainline in SAN, dropping comments, NAGs and variations', () => {
    expect(readPgnForGame(SICILIAN, { result: '1-0' })).toEqual({
      ok: true,
      moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4'],
    });
  });

  it('accepts bare movetext with no headers', () => {
    expect(readPgnForGame('1. d4 d5 2. c4', { result: '1/2-1/2' })).toEqual({ ok: true, moves: ['d4', 'd5', 'c4'] });
  });

  it('rejects an empty paste', () => {
    expect(readPgnForGame('  \n', { result: '1-0' })).toEqual({ ok: false, message: 'Paste a PGN first.' });
  });

  it('rejects illegal moves', () => {
    const result = readPgnForGame('1. e4 e4', { result: '1-0' });
    expect(result.ok).toBe(false);
  });

  it('rejects a PGN whose result contradicts the game', () => {
    const result = readPgnForGame(SICILIAN, { result: '0-1' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain('recorded as 0–1');
  });

  it('ignores an unknown result marker', () => {
    expect(readPgnForGame('[Result "*"]\n\n1. e4 *', { result: '0-1' }).ok).toBe(true);
  });

  it('rejects a PGN with no moves', () => {
    expect(readPgnForGame('[Result "1-0"]\n\n1-0', { result: '1-0' })).toEqual({ ok: false, message: 'This PGN has no moves.' });
  });

  it('rejects games from a set-up position', () => {
    const pgn = '[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/8/4K2R w K - 0 1"]\n\n1. O-O';
    expect(readPgnForGame(pgn, { result: '1-0' }).ok).toBe(false);
  });
});
