import { replayGame } from '@/features/games/gameReplay';

import {
  backToGame,
  getCurrentPosition,
  getMoveInput,
  goToGamePly,
  initialLineState,
  isPromotion,
  playMove,
  stepBack,
  stepForward,
  type AnalysisLineState,
} from './analysisLine';

// 1. e4 e5 2. Nf3 Nc6 3. Bb5
const game = replayGame(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
const atPly = (ply: number): AnalysisLineState => ({ gamePly: ply, variation: null });

describe('playMove', () => {
  it('stays in the game when the game’s own move is played', () => {
    expect(playMove(game, atPly(2), 'g1', 'f3')).toEqual(atPly(3));
  });

  it('starts a variation from the current game position', () => {
    const state = playMove(game, atPly(2), 'f1', 'c4');
    expect(state.variation).toMatchObject({ fromPly: 2, index: 0 });
    expect(getCurrentPosition(game, state)).toMatchObject({ ply: 3, san: 'Bc4' });
  });

  it('extends the variation, and replaces what followed when the user plays differently', () => {
    let state = playMove(game, atPly(2), 'f1', 'c4');
    state = playMove(game, state, 'g8', 'f6');
    state = playMove(game, state, 'd2', 'd3');
    expect(state.variation?.positions.map((position) => position.san)).toEqual(['Bc4', 'Nf6', 'd3']);

    state = stepBack(state); // back to after 2… Nf6
    state = playMove(game, state, 'b1', 'c3');
    expect(state.variation?.positions.map((position) => position.san)).toEqual(['Bc4', 'Nf6', 'Nc3']);
  });

  it('ignores illegal moves', () => {
    expect(playMove(game, atPly(0), 'e2', 'e5')).toEqual(atPly(0));
  });

  it('rejoins the game when its move is played at the branch point', () => {
    let state = playMove(game, atPly(2), 'f1', 'c4');
    state = stepBack(state); // branch point
    expect(playMove(game, state, 'g1', 'f3')).toEqual(atPly(3));
  });

  describe('promotion', () => {
    const start = [{ ply: 0, fen: '8/4P3/8/8/8/8/k7/7K w - - 0 1', san: null }];

    it('needs the chosen piece', () => {
      expect(isPromotion(start[0].fen, 'e7', 'e8')).toBe(true);
      expect(isPromotion(start[0].fen, 'h1', 'g1')).toBe(false);
      // Without a piece nothing is played.
      expect(playMove(start, atPly(0), 'e7', 'e8')).toEqual(atPly(0));
    });

    it('promotes to the chosen piece', () => {
      expect(getCurrentPosition(start, playMove(start, atPly(0), 'e7', 'e8', 'n')).san).toBe('e8=N');
      expect(getCurrentPosition(start, playMove(start, atPly(0), 'e7', 'e8', 'q')).san).toBe('e8=Q');
    });

    it('only follows the game when the same piece is chosen', () => {
      const game = [...start, { ply: 1, fen: '4Q3/8/8/8/8/8/k7/7K b - - 0 1', san: 'e8=Q' }];
      expect(playMove(game, atPly(0), 'e7', 'e8', 'q')).toEqual(atPly(1));
      expect(playMove(game, atPly(0), 'e7', 'e8', 'r').variation).not.toBeNull();
    });
  });
});

describe('backToGame', () => {
  it('returns to the game move the user was on before leaving the game', () => {
    let state = playMove(game, atPly(4), 'a2', 'a3');
    state = playMove(game, state, 'g8', 'f6');
    expect(backToGame(state)).toEqual(atPly(4));
  });
});

describe('navigation', () => {
  it('steps through the variation, then back out into the game', () => {
    let state = playMove(game, atPly(2), 'f1', 'c4');
    state = playMove(game, state, 'g8', 'f6');
    state = stepBack(state);
    expect(getCurrentPosition(game, state).san).toBe('Bc4');
    state = stepForward(game, state);
    expect(getCurrentPosition(game, state).san).toBe('Nf6');
    state = stepBack(stepBack(state)); // branch point: still in the variation
    expect(state.variation?.index).toBe(-1);
    expect(stepBack(state)).toEqual(atPly(1));
  });

  it('jumping to a game move leaves the variation', () => {
    const state = playMove(game, atPly(2), 'f1', 'c4');
    expect(goToGamePly(game, 5)).toEqual(atPly(5));
    expect(stepForward(game, initialLineState)).toEqual(atPly(1));
    expect(state.variation).not.toBeNull();
  });
});

describe('getMoveInput', () => {
  it('gives the side to move and its legal destinations', () => {
    const input = getMoveInput(game[1].fen);
    expect(input.turn).toBe('black');
    expect([...(input.dests.g8 ?? [])].sort()).toEqual(['f6', 'h6']);
    expect(input.dests.e1).toBeUndefined();
  });
});
