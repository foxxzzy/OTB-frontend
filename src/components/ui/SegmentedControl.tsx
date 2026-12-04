import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles, useTheme } from '@/styles';

import { Text } from './Text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `accent` colours the selected label (used for the primary games filter). */
  emphasis?: 'plain' | 'accent';
  size?: 'regular' | 'small';
  /** Stretch segments to fill the available width. */
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  emphasis = 'plain',
  size = 'regular',
  fill = false,
  style,
}: SegmentedControlProps<T>) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <View accessibilityRole="tablist" style={[styles.track, size === 'small' && styles.trackSmall, style]}>
      {options.map((option) => {
        const isSelected = option.value === value;
        const labelColor = isSelected ? (emphasis === 'accent' ? colors.copper : colors.ink) : emphasis === 'accent' ? colors.textMuted : colors.ink;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              size === 'small' ? styles.segmentSmall : styles.segmentRegular,
              fill && styles.segmentFill,
              isSelected && styles.segmentSelected,
            ]}
          >
            <Text variant="sectionLabel" color={labelColor} style={size === 'small' && styles.smallLabel} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  track: {
    flexDirection: 'row',
    backgroundColor: theme.colors.chip,
    borderRadius: 9,
    padding: 3,
  },
  trackSmall: {
    borderRadius: 8,
  },
  segment: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentRegular: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 7,
  },
  segmentSmall: {
    height: 28,
    minWidth: 38,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  segmentFill: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
  },
  segmentSelected: {
    backgroundColor: theme.colors.background,
    shadowColor: '#17150F',
    shadowOpacity: 0.1,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  smallLabel: {
    fontSize: 12,
  },
}));
