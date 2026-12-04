import { Pressable, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamily, makeStyles, useTheme } from '@/styles';

import { Text } from './Text';

interface ToggleButtonProps {
  label: string;
  disabled?:boolean;
  /** Filled background when on (e.g. "Saved", "Hide engine", active filters). */
  isActive: boolean;
  onPress: () => void;
  shape?: 'rounded' | 'pill';
  /** `switch` for on/off toggles; `button` when it opens something. */
  role?: 'switch' | 'button';
  style?: StyleProp<ViewStyle>;
}

/** Small outlined button used in headers and filter bars. */
export function ToggleButton({ label, isActive, onPress, shape = 'rounded', role = 'switch', style, disabled=false }: ToggleButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole={role}
      disabled={disabled}
      accessibilityState={{disabled,...(role==='switch'?{checked:isActive}:{})}}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && {opacity:0.45},
        shape === 'pill' ? styles.pill : styles.rounded,
        (isActive || pressed) && { backgroundColor: isActive?colors.copperTint:colors.chip },
        isActive && {borderColor:pressed?colors.copperPressed:colors.copper},
        style,
      ]}
    >
      <Text variant="footnote" color={isActive?colors.copper:colors.ink} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: {
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    justifyContent: 'center',
  },
  rounded: {
    height: 36,
    borderRadius: 9,
  },
  pill: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
  },
  label: {
    fontFamily: fontFamily.medium,
  },
}));
