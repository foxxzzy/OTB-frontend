import { View } from 'react-native';

import { layout, useTheme } from '@/styles';

export function ReviewProgress({ total, current }: { total: number; current: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 5, paddingHorizontal: layout.screenGutter, paddingTop: 6 }}>
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: index <= current ? colors.accent : colors.hairline }} />
      ))}
    </View>
  );
}
