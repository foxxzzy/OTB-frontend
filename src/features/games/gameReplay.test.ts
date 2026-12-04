import { formatPlyLabel, replayGame } from './gameReplay';

describe('replayGame', () => {
  it('gives the starting position then one position per move', () => {
    const positions = replayGame(['e4', 'e5', 'Nf3']);
    expect(positions).toHaveLength(4);
    expect(positions[0].fen).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(positions[3]).toMatchObject({ ply: 3, san: 'Nf3', lastMove: ['g1', 'f3'] });
    expect(positions[3].fen).toBe('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2');
  });

  it('stops at the first illegal move', () => {
    expect(replayGame(['e4', 'e4', 'Nf3'])).toHaveLength(2);
  });
});

describe('formatPlyLabel', () => {
  it('numbers White and Black moves', () => {
    const positions = replayGame(['e4', 'c5']);
    expect(formatPlyLabel(positions[0])).toBe('Starting position');
    expect(formatPlyLabel(positions[1])).toBe('1. e4');
    expect(formatPlyLabel(positions[2])).toBe('1… c5');
  });
});
