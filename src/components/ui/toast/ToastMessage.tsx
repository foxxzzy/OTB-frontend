import { Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { layout, makeStyles, useTheme } from '@/styles';

import { Text } from '../Text';

interface ToastMessageProps {
  message: string;
  opacity: Animated.Value;
}

// Sits above the tab bar (design: 104pt from the bottom edge).
const OFFSET_ABOVE_SAFE_AREA = 80;

export function ToastMessage({ message, opacity }: ToastMessageProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={[
        styles.toast,
        { bottom: insets.bottom + OFFSET_ABOVE_SAFE_AREA },
        { opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] },
      ]}
    >
      <Text variant="detailStrong" color={colors.background}>
        {message}
      </Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((theme) => ({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignSelf: 'center',
    maxWidth: layout.contentMaxWidth,
    marginHorizontal: 'auto',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: theme.colors.ink,
    shadowColor: '#0C0B09',
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
}));
