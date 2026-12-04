import { Platform, Switch, View } from 'react-native';

import { layout, makeStyles, useTheme } from '@/styles';

import { Text } from './Text';

interface SwitchRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

/** Full-width list row with an on/off switch. */
export function SwitchRow({ label, description, value, onValueChange, disabled = false }: SwitchRowProps) {
  const styles = useStyles();
  const { colors,scheme } = useTheme();
  // RN Web has a separate active-thumb prop; use the same contrast pair as native.
  const webSwitchProps: Record<string,string> = Platform.OS==='web' ? {activeThumbColor:colors.onCopper} : {};

  const offTrack=scheme==='light'?colors.textMuted:colors.hairline;
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.text}>
        <Text variant="bodyStrong">{label}</Text>
        {description ? (
          <Text variant="footnote" tone="muted" style={styles.description}>
            {description}
          </Text>
        ) : null}
      </View>
      <Switch
        {...webSwitchProps}
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: offTrack, true: colors.copper }}
        thumbColor={value ? colors.onCopper : '#FFFFFF'}
        ios_backgroundColor={offTrack}
      />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 56,
    paddingVertical: 10,
    paddingHorizontal: layout.screenGutter,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  disabled: {
    opacity: 0.45,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  description: {
    marginTop: 2,
  },
}));
