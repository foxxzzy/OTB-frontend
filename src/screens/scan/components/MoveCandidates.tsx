import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { ChessBoard } from '@/features/chessboard';
import { getPositionAtPly } from '@/features/games/gamePosition';
import type { GamePly } from '@/features/games/gameTypes';
import type { MoveToReview } from '@/features/scanning/scanTypes';
import { layout, useTheme } from '@/styles';

interface MoveCandidatesProps {
  item: MoveToReview;
  plies: GamePly[];
  onChoose: (move: string) => void;
}

/** The position before the unclear move, beside the likely readings. */
export function MoveCandidates({ item, plies, onChoose }: MoveCandidatesProps) {
  const { colors } = useTheme();
  const position = getPositionAtPly(plies, item.positionPly);

  return (
    <View style={styles.container}>
      <View style={styles.board}>
        <ChessBoard fen={position.fen} lastMove={position.lastMove} showCoordinates={false} />
        <Text variant="micro" tone="muted" style={styles.boardLabel}>
          {item.positionLabel}
        </Text>
      </View>
      <View style={styles.candidates}>
        <Text variant="sectionLabel" tone="muted" style={styles.heading}>
          Likely moves
        </Text>
        {item.candidates.map((candidate, index) => {
          // The first candidate is the reader's best guess.
          const isSuggested = index === 0;
          return (
            <Pressable
              key={candidate.move}
              accessibilityRole="button"
              onPress={() => onChoose(candidate.move)}
              style={({ pressed }) => [
                styles.candidate,
                { borderColor: isSuggested ? colors.hairline : colors.hairlineFaint },
                (isSuggested || pressed) && { backgroundColor: colors.chip },
              ]}
            >
              <Text variant="monoLarge" style={styles.move}>
                {candidate.move}
              </Text>
              <Text variant="micro" tone="muted" style={styles.note}>
                {candidate.isLegal ? 'legal' : 'illegal here'}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    paddingHorizontal: layout.screenGutter,
    paddingTop: 18,
  },
  board: {
    width: 150,
  },
  boardLabel: {
    fontSize: 11,
    marginTop: 7,
  },
  candidates: {
    flex: 1,
    minWidth: 0,
  },
  heading: {
    fontSize: 12.5,
    marginBottom: 9,
  },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 48,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  move: {
    fontSize: 16,
  },
  note: {
    fontSize: 11,
  },
});
