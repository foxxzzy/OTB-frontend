import { View } from 'react-native';

import { useTheme } from '@/styles';

// The bar shows White's share, clamped so neither side ever vanishes.
const PAWNS_PER_HALF = 3.125;
const MIN_SHARE = 8;
const MAX_SHARE = 92;

/** Vertical bar beside the board: White's advantage fills from the bottom. */
export function EvaluationBar({ evaluation }: { evaluation: number }) {
  const { colors } = useTheme();
  const whiteShare = Math.max(MIN_SHARE, Math.min(MAX_SHARE, 50 + (evaluation / PAWNS_PER_HALF) * 50));

  return (
    <View
      accessibilityLabel={`Evaluation ${evaluation.toFixed(1)} for White`}
      style={{ width: 9, borderRadius: 5, overflow: 'hidden', backgroundColor: colors.blackPiece, justifyContent: 'flex-end' }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${whiteShare}%`, backgroundColor: colors.whitePiece }} />
    </View>
  );
}
