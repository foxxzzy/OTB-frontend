import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { Text } from '@/components/ui/Text';

export type MoveEntryMode = 'board' | 'type';

interface MoveEntryModeSheetProps {
  visible: boolean;
  onClose: () => void;
  onChoose: (mode: MoveEntryMode) => void;
  /** Offered when adding a new game: save it with the result only. */
  onSkip?: () => void;
}

/** How the user wants to enter the moves; they can switch later on the move screen. */
export function MoveEntryModeSheet({ visible, onClose, onChoose, onSkip }: MoveEntryModeSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Enter the moves">
      <Text variant="body" tone="secondary" style={{ marginTop: 4 }}>
        Choose how to put them in. You can switch at any time.
      </Text>
      <View style={{ marginTop: 10, marginHorizontal: -20 }}>
        <ChoiceRow
          label="On the board"
          description="Tap a piece, then the square it moves to"
          selected={false}
          onPress={() => onChoose('board')}
        />
        <ChoiceRow
          label="Type them"
          description="A chess keypad suggests the legal moves as you type"
          selected={false}
          onPress={() => onChoose('type')}
        />
      </View>
      {onSkip && <Button variant="ghost" label="Save without moves" onPress={onSkip} style={{ marginTop: 10 }} />}
    </BottomSheet>
  );
}
