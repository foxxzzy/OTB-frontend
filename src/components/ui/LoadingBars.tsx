import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useTheme } from '@/styles';

const BAR_COUNT = 4;
const STAGGER_MS = 130;
const CYCLE_MS = 1050;

/** Pulsing bars used while something is being processed. */
export function LoadingBars() {
  const { colors } = useTheme();
  const progress = useRef(Array.from({ length: BAR_COUNT }, () => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = progress.map((value, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * STAGGER_MS),
          Animated.timing(value, { toValue: 1, duration: CYCLE_MS / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(value, { toValue: 0, duration: CYCLE_MS / 2, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [progress]);

  return (
    <View accessibilityRole="progressbar" style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 40 }}>
      {progress.map((value, index) => (
        <Animated.View
          key={index}
          style={{
            width: 6,
            height: 34,
            borderRadius: 3,
            backgroundColor: colors.accent,
            opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }),
            transform: [{ scaleY: value.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) }],
          }}
        />
      ))}
    </View>
  );
}
