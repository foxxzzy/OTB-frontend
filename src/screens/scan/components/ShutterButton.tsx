import { Pressable, View } from 'react-native';

import { useTheme } from '@/styles';

export function ShutterButton({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingTop: 26, paddingBottom: 22 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Capture page"
        onPress={onPress}
        style={({ pressed }) => ({
          width: 72,
          height: 72,
          borderRadius: 36,
          borderWidth: 3,
          borderColor: 'rgba(245,242,234,0.9)',
          backgroundColor: colors.camera.text,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        })}
      />
    </View>
  );
}
