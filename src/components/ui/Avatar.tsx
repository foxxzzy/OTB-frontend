import { View } from 'react-native';

import { makeStyles } from '@/styles';

import { Text } from './Text';

export type AvatarSize = 'small' | 'medium' | 'large' | 'xlarge';

const DIAMETER: Record<AvatarSize, number> = { small: 36, medium: 40, large: 58, xlarge: 62 };
const FONT_SIZE: Record<AvatarSize, number> = { small: 12.5, medium: 14, large: 19, xlarge: 20 };

interface AvatarProps {
  /** Null renders a dashed placeholder circle. */
  initials: string | null;
  size?: AvatarSize;
}

export function Avatar({ initials, size = 'medium' }: AvatarProps) {
  const styles = useStyles();
  const diameter = DIAMETER[size];

  return (
    <View
      style={[
        styles.circle,
        { width: diameter, height: diameter, borderRadius: diameter / 2 },
        initials ? styles.filled : styles.placeholder,
      ]}
    >
      {initials && (
        <Text variant="sectionLabel" tone="secondary" style={{ fontSize: FONT_SIZE[size], lineHeight: FONT_SIZE[size] * 1.2 }}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: theme.colors.chip,
  },
  placeholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.hairline,
  },
}));
