import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Text } from '@/components/ui/Text';
import type { PromotionPiece } from '@/features/analysis/analysisLine';
import { ChessPiece, type BoardOrientation, type PieceRole } from '@/features/chessboard';
import { makeStyles, useTheme } from '@/styles';

const CHOICES: { piece: PromotionPiece; role: PieceRole; label: string }[] = [
  { piece: 'q', role: 'queen', label: 'Queen' },
  { piece: 'r', role: 'rook', label: 'Rook' },
  { piece: 'b', role: 'bishop', label: 'Bishop' },
  { piece: 'n', role: 'knight', label: 'Knight' },
];

interface PromotionPickerSheetProps {
  visible: boolean;
  colour: BoardOrientation;
  onPick: (piece: PromotionPiece) => void;
  /** Closing without a choice cancels the move. */
  onCancel: () => void;
}

/** Choose the piece a pawn promotes to. */
export function PromotionPickerSheet({ visible, colour, onPick, onCancel }: PromotionPickerSheetProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <BottomSheet visible={visible} onClose={onCancel} title="Promote to">
      <View style={styles.row}>
        {CHOICES.map(({ piece, role, label }) => (
          <Pressable
            key={piece}
            accessibilityRole="button"
            accessibilityLabel={`Promote to ${label.toLowerCase()}`}
            onPress={() => onPick(piece)}
            style={({ pressed }) => [styles.choice, pressed && { backgroundColor: colors.chip }]}
          >
            <ChessPiece colour={colour} role={role} size={46} />
            <Text variant="micro" tone="secondary" style={{ marginTop: 4 }}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  choice: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    backgroundColor: theme.colors.surface,
  },
}));
