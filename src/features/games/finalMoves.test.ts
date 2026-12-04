import { toFinalMoves } from './finalMoves';

describe('toFinalMoves', () => {
  it('derives the ECO from the final moves', () => {
    expect(toFinalMoves(['e4', 'e6', 'd4', 'd5'])).toEqual({ moves: ['e4', 'e6', 'd4', 'd5'], eco: 'C00' });
  });

  it('recomputes after a correction', () => {
    const transcribed = toFinalMoves(['e4', 'e6']);
    const corrected = toFinalMoves(['e4', 'c6']);
    expect(transcribed.eco).toBe('C00');
    expect(corrected.eco).toBe('B10');
  });

  it('stores no ECO when no opening is identified', () => {
    expect(toFinalMoves([]).eco).toBeNull();
  });
});
