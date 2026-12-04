import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, makeStyles } from '@/styles';

import { BackButton } from './BackButton';

interface ScreenHeaderProps {
  /** Replaces the back button, e.g. the camera's close icon. */
  leading?: ReactNode;
  backLabel?: string;
  backVariant?: 'back' | 'plain';
  onBack?: () => void;
  /** Centre content, e.g. a progress label. */
  title?: ReactNode;
  /** Actions opposite Back; custom leading content retains its explicit placement. */
  actions?: ReactNode;
  /** Background override for the always-dark camera screen. */
  backgroundColor?: string;
}

/** Pushed-screen convention: Back on the left, page actions on the right. */
export function ScreenHeader({ leading, backLabel, backVariant, onBack, title, actions, backgroundColor }: ScreenHeaderProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingTop: Math.max(insets.top, 12) }, backgroundColor ? { backgroundColor } : null]}>
      <View style={styles.row}>
        <View style={styles.side}>
          {leading ?? <BackButton label={backLabel} variant={backVariant} onPress={onBack} />}
        </View>
        {title ? <View style={styles.title}>{title}</View> : null}
        <View style={[styles.side, styles.actions]}>{actions}</View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    backgroundColor: theme.colors.background,
    zIndex: 5,
  },
  row: {
    width: '100%',
    maxWidth: layout.wideContentMaxWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 2,
  },
  side: {
    flex: 1,
    flexDirection: 'row',
  },
  title: {
    flexShrink: 0,
    alignItems: 'center',
  },
  actions: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
}));
