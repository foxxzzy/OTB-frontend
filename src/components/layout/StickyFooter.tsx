import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, makeStyles } from '@/styles';

/** Action bar pinned to the bottom of a screen, e.g. "Analyse game" or "Enter tournament". */
export function StickyFooter({ children, maxWidth = layout.contentMaxWidth }: { children: ReactNode; maxWidth?: number }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) + 14 }]}>
      <View style={[styles.content, { maxWidth }]}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    paddingTop: 12,
    paddingHorizontal: layout.screenGutter,
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairlineFaint,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
}));
