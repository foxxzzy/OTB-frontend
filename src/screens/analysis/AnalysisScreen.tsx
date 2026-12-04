import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';

import type { RootScreenProps } from '@/app/navigation/routes';
import { DividedSection } from '@/components/layout/DividedSection';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { TwoColumnLayout } from '@/components/layout/TwoColumnLayout';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import {
  backToGame,
  getCurrentPosition,
  getMoveInput,
  goToEnd,
  goToGamePly,
  goToStart,
  initialLineState,
  isInCheck,
  isPromotion,
  playMove,
  stepBack,
  stepForward,
  type PromotionPiece,
} from '@/features/analysis/analysisLine';
import { LocalEngineProvider, useEngineEvaluation } from '@/features/analysis/engine';
import type { BoardSquare } from '@/features/chessboard';
import { MoveList } from '@/features/games/components/MoveList';
import { replayGame } from '@/features/games/gameReplay';
import { getMyGame } from '@/features/games/gameRepository';
import type { Game } from '@/features/games/gameTypes';
import { classifyOpening } from '@/features/openings/openingLookup';
import { useFocusedData } from '@/hooks/useFocusedData';

import { AnalysisBoardPanel, type BoardNavigation } from './components/AnalysisBoardPanel';
import { EngineSection } from './components/EngineSection';
import { OpeningSection } from './components/OpeningSection';
import { PromotionPickerSheet } from '@/features/games/components/PromotionPickerSheet';
import { VariationBar } from './components/VariationBar';

// Lightweight, on-device analysis: the board and replay, Stockfish 18 running
// locally for the position on the board, and the opening from local ECO data.
// The user can play any legal move to explore their own line, then return to
// the game. Nothing is sent to a server or saved; there is no full-game review.
export function AnalysisScreen({ route }: RootScreenProps<'Analysis'>) {
  const { gameId } = route.params;
  const load = useCallback((signal?:AbortSignal) => getMyGame(gameId,signal), [gameId]);
  const { state, reload } = useFocusedData(load, 'We couldn’t load this game.');

  if (state.status === 'ready' && state.data && state.data.moves.length > 0) {
    // The engine lives only while this screen does.
    return (
      <LocalEngineProvider>
        <Analysis game={state.data} />
      </LocalEngineProvider>
    );
  }

  return (
    <Screen header={<ScreenHeader backLabel="Game" />}>
      {state.status === 'loading' && <LoadingState variant="board" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load this game" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' &&
        (state.data ? (
          <EmptyState title="No moves to analyse" message="Scan the scoresheet or paste a PGN on the game page to add the moves." />
        ) : (
          <EmptyState title="Game not found" message="This game may have been deleted." />
        ))}
    </Screen>
  );
}

export function Analysis({ game,onBack }: { game: Pick<Game,'moves'|'colour'>&{startingFen?:string;firstPly?:number};onBack?:()=>void }) {
  const positions = useMemo(() => replayGame(game.moves,game.startingFen), [game.moves,game.startingFen]);
  const opening = useMemo(() => classifyOpening(game.moves), [game.moves]);
  const [line, setLine] = useState(initialLineState);
  const position = getCurrentPosition(positions, line);
  const engine = useEngineEvaluation(position.fen);
  const moveInput = useMemo(() => getMoveInput(position.fen), [position.fen]);
  const check = useMemo(() => isInCheck(position.fen), [position.fen]);
  const goToPly = useCallback((ply: number) => setLine(goToGamePly(positions, ply)), [positions]);
  // A pawn reaching the last rank waits here until the user picks a piece.
  const [pendingPromotion, setPendingPromotion] = useState<{ from: BoardSquare; to: BoardSquare } | null>(null);
  // Bumped to put the board back when a promotion is cancelled.
  const [boardSyncKey, setBoardSyncKey] = useState(0);

  const handleMove = (from: BoardSquare, to: BoardSquare) => {
    if (isPromotion(position.fen, from, to)) setPendingPromotion({ from, to });
    else setLine((current) => playMove(positions, current, from, to));
  };
  const promote = (piece: PromotionPiece) => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    setLine((current) => playMove(positions, current, from, to, piece));
  };
  const cancelPromotion = () => {
    setPendingPromotion(null);
    setBoardSyncKey((key) => key + 1);
  };

  const navigation: BoardNavigation = {
    goFirst: () => setLine(goToStart),
    goPrevious: () => setLine(stepBack),
    goNext: () => setLine((current) => stepForward(positions, current)),
    goLast: () => setLine((current) => goToEnd(positions, current)),
  };
  const replayedMoves = useMemo(() => game.moves.slice(0, positions.length - 1), [game.moves, positions.length]);

  return (
    <Screen header={<ScreenHeader backLabel="Game" onBack={onBack}/>} width="wide">
      <TwoColumnLayout
        primary={
          <>
            <AnalysisBoardPanel
              position={position}
              firstPly={game.firstPly}
              orientation={game.colour}
              navigation={navigation}
              engine={engine}
              moveInput={moveInput}
              check={check}
              onMove={handleMove}
              syncKey={boardSyncKey}
            />
            {line.variation && (
              <VariationBar
                variation={line.variation}
                firstPly={game.firstPly}
                branch={positions[line.variation.fromPly]}
                onBackToGame={() => setLine(backToGame)}
              />
            )}
          </>
        }
        secondary={
          <>
            <EngineSection engine={engine} />
            {!game.startingFen&&<OpeningSection opening={opening} onJumpToEndOfTheory={goToPly} />}
            <DividedSection spacing={18} style={{ paddingTop: 14 }}>
              <SectionHeader title="Moves" />
              <View style={{ marginTop: 8 }}>
                <MoveList
                  moves={replayedMoves}
                  firstPly={game.firstPly}
                  currentPly={line.variation ? line.variation.fromPly : line.gamePly}
                  onSelectPly={goToPly}
                  maxHeight={220}
                />
              </View>
              {replayedMoves.length < game.moves.length && (
                <Text variant="footnote" tone="muted" style={{ marginTop: 8 }}>
                  Move {replayedMoves.length + 1} isn’t legal here, so the game can only be replayed up to that point.
                </Text>
              )}
            </DividedSection>
          </>
        }
      />
      <PromotionPickerSheet
        visible={pendingPromotion !== null}
        colour={moveInput.turn}
        onPick={promote}
        onCancel={cancelPromotion}
      />
    </Screen>
  );
}
