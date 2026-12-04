import { classifyOpening, getGameOpening, lookupEco, normaliseEco } from './openingLookup';

const NAJDORF = ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'];

describe('classifyOpening', () => {
  it('finds the deepest named position', () => {
    expect(classifyOpening(NAJDORF)).toEqual({
      eco: 'B90',
      name: 'Sicilian Defense',
      variation: 'Najdorf Variation',
      matchedPly: 10,
    });
  });

  it('keeps the last named position when the game leaves theory', () => {
    const match = classifyOpening([...NAJDORF, 'a4', 'h5', 'Ra3', 'Rh6']);
    expect(match?.eco).toBe('B90');
    expect(match?.matchedPly).toBe(10);
  });

  it('matches transpositions by position', () => {
    const nimzo = classifyOpening(['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4']);
    const viaEnglish = classifyOpening(['c4', 'e6', 'Nc3', 'Nf6', 'd4', 'Bb4']);
    expect(nimzo?.name).toBe('Nimzo-Indian Defense');
    expect(viaEnglish).toEqual(nimzo);
  });

  it('names a family with no variation', () => {
    expect(classifyOpening(['e4', 'c6'])).toEqual({ eco: 'B10', name: 'Caro-Kann Defense', variation: null, matchedPly: 2 });
  });

  it('stops at an illegal move', () => {
    expect(classifyOpening(['e4', 'c5', 'Ke5'])?.matchedPly).toBe(2);
  });

  it('returns null for no moves', () => {
    expect(classifyOpening([])).toBeNull();
  });
});

describe('lookupEco', () => {
  it('gives the most general name for a code', () => {
    expect(lookupEco('B90')).toEqual({ eco: 'B90', name: 'Sicilian Defense', variation: 'Najdorf Variation' });
  });

  it('returns null for unknown or missing codes', () => {
    expect(lookupEco(null)).toBeNull();
    expect(lookupEco('Z99')).toBeNull();
  });
});

describe('getGameOpening', () => {
  it('prefers the moves over a stored code', () => {
    expect(getGameOpening({ moves: NAJDORF, eco: 'C00' })?.eco).toBe('B90');
  });

  it('uses the stored code for games without moves', () => {
    expect(getGameOpening({ moves: [], eco: 'C00' })?.name).toBe('French Defense');
  });
});

describe('normaliseEco', () => {
  it('normalises valid codes and rejects others', () => {
    expect(normaliseEco(' b90 ')).toBe('B90');
    expect(normaliseEco('F10')).toBeNull();
  });
});
