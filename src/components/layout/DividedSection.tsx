import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { layout, makeStyles } from '@/styles';

interface DividedSectionProps {
  children: ReactNode;
  /** Space above the divider. */
  spacing?: number;
  /** Omit the screen gutter when the section is already inside a padded container. */
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A content block separated from the one above by a faint rule. */
export function DividedSection({ children, spacing = 22, inset = true, style }: DividedSectionProps) {
  const styles = useStyles();
  return (
    <View style={[styles.section, { marginTop: spacing }, inset && styles.inset, style]}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  section: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairlineFaint,
  },
  inset: {
    marginHorizontal: layout.screenGutter,
  },
}));
