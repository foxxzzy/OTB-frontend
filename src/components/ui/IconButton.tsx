import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { layout } from '@/styles';

interface IconButtonProps {
  testID?: string;
  accessibilityLabel: string;
  onPress: () => void;
  children: ReactNode;
  width?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

/** A 44pt square touch target around an icon. */
export function IconButton({ testID,accessibilityLabel, onPress, children, width = layout.minTouchTarget, style, disabled = false }: IconButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        { width, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.5 : 1 },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}
