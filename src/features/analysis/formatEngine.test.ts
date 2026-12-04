import type { EngineEvaluation } from './engine';
import { formatLine, formatScore, toBarEvaluation } from './formatEngine';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const evaluation = (changes: Partial<EngineEvaluation>): EngineEvaluation => ({
  fen: AFTER_E4,
  depth: 16,
  scoreCp: 30,
  mate: null,
  bestMove: 'c5',
  principalVariation: ['c5'],
  isFinal: true,
  ...changes,
});

describe('formatScore', () => {
  it('formats pawns and mates from White’s point of view', () => {
    expect(formatScore(evaluation({ scoreCp: 60 }))).toBe('+0.6');
    expect(formatScore(evaluation({ scoreCp: null, mate: 3 }))).toBe('#3');
    expect(formatScore(evaluation({ scoreCp: null, mate: -2 }))).toBe('#−2');
    expect(formatScore(evaluation({ scoreCp: null, mate: 0 }))).toBe('Checkmate');
  });
});

describe('toBarEvaluation', () => {
  it('pins mates to the ends of the bar', () => {
    expect(toBarEvaluation(evaluation({ scoreCp: 125 }))).toBe(1.25);
    expect(toBarEvaluation(evaluation({ scoreCp: null, mate: -4 }))).toBe(-10);
    // Black to move and mated: White has won.
    expect(toBarEvaluation(evaluation({ scoreCp: null, mate: 0 }))).toBe(10);
  });
});

describe('formatLine', () => {
  it('numbers a line starting with Black', () => {
    expect(formatLine(AFTER_E4, ['c5', 'Nf3', 'd6', 'd4'])).toBe('1… c5 2. Nf3 d6 3. d4');
  });

  it('numbers a line starting with White', () => {
    expect(formatLine('rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', ['Nf3', 'd6'])).toBe('2. Nf3 d6');
  });
});
