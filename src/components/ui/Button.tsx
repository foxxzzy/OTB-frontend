import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamily, makeStyles, radius, useTheme } from '@/styles';

import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link' | 'destructive';
export type ButtonSize = 'large' | 'regular' | 'small';

interface ButtonProps {
  testID?: string;
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon rendered before the label; receives the resolved text colour. */
  leadingIcon?: (color: string) => ReactNode;
  /** Element rendered after the label (e.g. a chevron). */
  trailing?: ReactNode;
  accessibilityLabel?: string;
  /** Allow long action labels to grow vertically with larger accessibility text. */
  multiline?: boolean;
  /** Ignores presses and dims the button, e.g. while a request is running. */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const HEIGHT: Record<ButtonSize, number> = { large: 56, regular: 50, small: 44 };

export function Button({
  testID,
  label,
  onPress,
  variant = 'primary',
  size = 'regular',
  leadingIcon,
  trailing,
  accessibilityLabel,
  multiline = false,
  disabled = false,
  style,
}: ButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const isFilled = variant === 'primary' || variant === 'destructive';
  const textColor = isFilled ? (variant==='destructive'?colors.onDestructive:colors.onPrimary) : variant === 'link' ? colors.accent : variant === 'ghost' ? colors.muted : colors.ink;
  const isText = variant === 'ghost' || variant === 'link';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { minHeight: isText ? 44 : HEIGHT[size], borderRadius: size === 'large' ? radius.xl : radius.lg },
        variant === 'primary' && { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
        variant === 'destructive' && { backgroundColor: colors.destructive, opacity: pressed ? 0.85 : 1 },
        variant === 'secondary' && [styles.secondary, pressed && { backgroundColor: colors.chip }],
        isText && [styles.text, pressed && styles.pressedText],
        disabled && styles.disabled,
        multiline && {paddingVertical:12},
        style,
      ]}
    >
      <View style={[styles.content,multiline && {maxWidth:'100%'}]}>
        {leadingIcon?.(textColor)}
        <Text
          variant={isFilled ? 'rowTitle' : 'bodyStrong'}
          color={textColor}
          style={[size !== 'small' && isFilled && styles.primaryLabel, variant === 'link' && styles.linkLabel,multiline && {flexShrink:1,textAlign:'center'}]}
          numberOfLines={multiline ? undefined : 1}
        >
          {label}
        </Text>
        {trailing}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondary: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: theme.colors.hairline,
  },
  text: {
    paddingHorizontal: 0,
  },
  pressedText: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  primaryLabel: {
    fontSize: 16,
  },
  linkLabel: {
    fontFamily: fontFamily.semiBold,
    fontSize: 14,
  },
}));
