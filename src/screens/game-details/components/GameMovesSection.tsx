import {useMemo, useState} from 'react';
import {View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {ChessBoard} from '@/features/chessboard/ChessBoard';
import {MoveList} from '@/features/games/components/MoveList';
import {MoveStepper} from '@/features/games/components/MoveStepper';
import {formatPlyLabel, replayGame} from '@/features/games/gameReplay';
import type {Game} from '@/features/games/gameTypes';
import {formatOpeningName, getGameOpening} from '@/features/openings/openingLookup';
import {pluralize} from '@/utils/pluralize';

/** Read-only replay; no board move handler, engine, or database mutations. */
export function GameMovesSection({game, onCorrectMoves}: {game: Pick<Game, 'moves'|'colour'|'eco'>; onCorrectMoves?: () => void}) {
 const positions = useMemo(() => replayGame(game.moves), [game.moves]);
 const [ply, setPly] = useState(0);
 const current = Math.min(ply, positions.length - 1), position = positions[current];
 const legalMoves = useMemo(() => game.moves.slice(0, positions.length - 1), [game.moves, positions.length]);
 const opening = useMemo(() => getGameOpening({...game, moves: legalMoves}), [game, legalMoves]);
 const go = (next: number) => setPly(Math.max(0, Math.min(next, positions.length - 1)));
 return <View style={{gap: 14}}>
  <ChessBoard fen={position.fen} lastMove={position.lastMove} orientation={game.colour} accessibilityLabel={`Game board: ${formatPlyLabel(position)}`}/>
  <MoveStepper onFirst={() => go(0)} onPrevious={() => go(current - 1)} onNext={() => go(current + 1)} onLast={() => go(positions.length - 1)} canGoPrevious={current > 0} canGoNext={current < positions.length - 1}>
   <Text variant="mono" align="center" accessibilityLiveRegion="polite">{current ? formatPlyLabel(position) : 'Start'}</Text>
  </MoveStepper>
  {opening && <View style={{gap: 3}}><Text variant="bodyStrong">{formatOpeningName(opening)}</Text><Text variant="caption" tone="muted">{opening.eco} · {pluralize(Math.ceil(legalMoves.length / 2), 'move')}</Text></View>}
  <View style={{gap: 8}}><Text variant="sectionLabel" tone="secondary">Moves</Text><MoveList moves={legalMoves} currentPly={current} onSelectPly={go} maxHeight={176}/></View>
  {legalMoves.length < game.moves.length && <View style={{gap: 4}}><Text tone="warning">The next recorded move isn’t legal in this position. Your saved moves are unchanged; replay stops here.</Text>{onCorrectMoves && <Button label="Correct moves" variant="link" onPress={onCorrectMoves}/>}</View>}
 </View>;
}
