import { Pressable, View } from 'react-native';

import { useTheme } from '@/styles';

const HEIGHT = 72;
const HALF = HEIGHT / 2;
/** Evaluations beyond ±2 pawns are drawn at full height. */
const CLAMP = 2;
const MAX_BAR = 34;

interface EvaluationGraphProps {
  evaluationByMove: number[];
  /** Index into `evaluationByMove` of the move on the board. */
  currentMoveIndex: number;
  onSelectMove: (moveIndex: number) => void;
}

/** One bar per move above (White better) or below (Black better) a centre line. */
export function EvaluationGraph({ evaluationByMove, currentMoveIndex, onSelectMove }: EvaluationGraphProps) {
  const { colors } = useTheme();
  const cursorPercent = evaluationByMove.length > 1 ? (currentMoveIndex / (evaluationByMove.length - 1)) * 100 : 0;

  return (
    <View style={{ height: HEIGHT, flexDirection: 'row', gap: 1 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: HALF, height: 1, backgroundColor: colors.hairline }} />
      <View
        style={{ position: 'absolute', top: 0, bottom: 0, width: 1.5, left: `${cursorPercent}%`, backgroundColor: colors.accent }}
      />
      {evaluationByMove.map((evaluation, index) => {
        const clamped = Math.max(-CLAMP, Math.min(CLAMP, evaluation));
        const barHeight = Math.max(2, (Math.abs(clamped) / CLAMP) * MAX_BAR);
        return (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={`Move ${index + 1}, evaluation ${evaluation}`}
            onPress={() => onSelectMove(index)}
            style={{ flex: 1, minWidth: 0, height: HEIGHT }}
          >
            <View
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: clamped >= 0 ? HALF - barHeight : HALF,
                height: barHeight,
                borderRadius: 1,
                backgroundColor: clamped >= 0 ? colors.inkSecondary : colors.loss,
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
