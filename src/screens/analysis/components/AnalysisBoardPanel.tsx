import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { EvaluationBar } from '@/features/analysis/components/EvaluationBar';
import type { EngineEvaluationState } from '@/features/analysis/engine';
import { formatScore, toBarEvaluation } from '@/features/analysis/formatEngine';
import { ChessBoard, type BoardMoveInput, type BoardSquare } from '@/features/chessboard';
import { MoveStepper } from '@/features/games/components/MoveStepper';
import { formatPlyLabel, type ReplayPosition } from '@/features/games/gameReplay';
import type { PieceColour } from '@/features/games/gameTypes';
import { layout } from '@/styles';

export interface BoardNavigation {
  goFirst: () => void;
  goPrevious: () => void;
  goNext: () => void;
  goLast: () => void;
}

interface AnalysisBoardPanelProps {
  position: ReplayPosition;
  firstPly?:number;
  orientation: PieceColour;
  navigation: BoardNavigation;
  engine: EngineEvaluationState;
  /** Any legal move can be played, not only the game's. */
  moveInput: BoardMoveInput;
  check: boolean;
  onMove: (from: BoardSquare, to: BoardSquare) => void;
  /** See ChessBoard `syncKey`. */
  syncKey: number;
}

/** The existing board and move stepper, with the local engine's evaluation beside it. */
export function AnalysisBoardPanel({ position, orientation, navigation, engine, moveInput, check, onMove, syncKey,firstPly=1 }: AnalysisBoardPanelProps) {
  const { evaluation, status } = engine;

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: layout.screenGutter, paddingTop: 18 }}>
        {/* Neutral until this position has an evaluation: never show the previous one. */}
        <EvaluationBar evaluation={evaluation ? toBarEvaluation(evaluation) : 0} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ChessBoard
            fen={position.fen}
            lastMove={position.lastMove}
            orientation={orientation}
            moveInput={moveInput}
            check={check}
            onMove={onMove}
            syncKey={syncKey}
            accessibilityLabel={`Board after ${formatPlyLabel(position,firstPly)}`}
          />
        </View>
      </View>
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 10 }}>
        <MoveStepper
          onFirst={navigation.goFirst}
          onPrevious={navigation.goPrevious}
          onNext={navigation.goNext}
          onLast={navigation.goLast}
        >
          <Text variant="monoLarge" numberOfLines={1}>
            {formatPlyLabel(position,firstPly)}
          </Text>
          <Text variant="micro" tone="muted" style={{ fontSize: 11, marginTop: 4 }}>
            {status === 'failed'
              ? 'Engine unavailable'
              : evaluation
                ? `Engine ${formatScore(evaluation)}${evaluation.depth > 0 ? ` · depth ${evaluation.depth}` : ''}`
                : status === 'starting'
                  ? 'Starting engine…'
                  : 'Thinking…'}
          </Text>
        </MoveStepper>
      </View>
    </View>
  );
}
