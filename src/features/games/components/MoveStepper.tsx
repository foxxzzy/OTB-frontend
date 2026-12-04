import type { ReactNode } from 'react';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { FirstMoveIcon, LastMoveIcon, NextMoveIcon, PreviousMoveIcon } from '@/components/ui/icons';
import { useTheme } from '@/styles';

interface MoveStepperProps {
  onPrevious: () => void;
  onNext: () => void;
  /** Provide both to show jump-to-start / jump-to-end buttons. */
  onFirst?: () => void;
  onLast?: () => void;
  /** Centre content: the current move label. */
  children: ReactNode;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
}

/** Previous / next controls either side of the current move. */
export function MoveStepper({ onPrevious, onNext, onFirst, onLast, children, canGoPrevious = true, canGoNext = true }: MoveStepperProps) {
  const { colors } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        {onFirst && (
          <IconButton accessibilityLabel="First move" onPress={onFirst} disabled={!canGoPrevious}>
            <FirstMoveIcon color={colors.inkSecondary} />
          </IconButton>
        )}
        <IconButton accessibilityLabel="Previous move" onPress={onPrevious} width={48} disabled={!canGoPrevious}>
          <PreviousMoveIcon color={colors.ink} />
        </IconButton>
      </View>
      <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>{children}</View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        <IconButton accessibilityLabel="Next move" onPress={onNext} width={48} disabled={!canGoNext}>
          <NextMoveIcon color={colors.ink} />
        </IconButton>
        {onLast && (
          <IconButton accessibilityLabel="Last move" onPress={onLast} disabled={!canGoNext}>
            <LastMoveIcon color={colors.inkSecondary} />
          </IconButton>
        )}
      </View>
    </View>
  );
}
