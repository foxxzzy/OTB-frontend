import { useCallback, useMemo, useState } from 'react';
import {Chess} from 'chess.js';

import { replayGame, type ReplayPosition } from '../gameReplay';

export interface MoveDraft {
  moves: string[];
  /** Every position, starting position first; the last is the one to move from. */
  positions: ReplayPosition[];
  current: ReplayPosition;
  play: (san: string) => void;
  playMany: (sans: string[]) => void;
  undo: () => void;
  clear: () => void;
}

/** A paste is one edit: reject the whole edit if any move is illegal. */
function appendLegalMoves(current:string[], additions:string[]):string[] {
  const positions=replayGame(current);
  if(positions.length!==current.length+1)return current;
  const chess=new Chess(positions[positions.length-1].fen);
  try{return [...current,...additions.map(san=>chess.move(san).san)];}
  catch{return current;}
}

/** The list of moves being entered. Moves come from legal-move sources, so they always replay. */
export function useMoveDraft(initialMoves: string[] = []): MoveDraft {
  const [moves, setMoves] = useState(initialMoves);
  const positions = useMemo(() => replayGame(moves), [moves]);

  return {
    moves,
    positions,
    current: positions[positions.length - 1],
    play: useCallback((san: string) => setMoves((current) => appendLegalMoves(current,[san])), []),
    playMany: useCallback((sans: string[]) => setMoves((current) => appendLegalMoves(current,sans)), []),
    undo: useCallback(() => setMoves((current) => current.slice(0, -1)), []),
    clear: useCallback(() => setMoves([]), []),
  };
}
