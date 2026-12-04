import { checkResultAgainstMoves } from './resultCheck';

const FOOLS_MATE = ['f3', 'e5', 'g4', 'Qh4#'];

describe('checkResultAgainstMoves', () => {
  it('warns when a checkmate contradicts the result', () => {
    expect(checkResultAgainstMoves(FOOLS_MATE, '1-0')).toBe('These moves end in checkmate for Black, but the result is 1–0.');
    expect(checkResultAgainstMoves(FOOLS_MATE, '0-1')).toBeNull();
  });

  it('says nothing for unfinished games or no moves', () => {
    expect(checkResultAgainstMoves(['e4', 'e5'], '1-0')).toBeNull();
    expect(checkResultAgainstMoves([], '1/2-1/2')).toBeNull();
  });
});
