import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/styles';

const HEIGHT = 150;
const LINE_SPACING = 12;

// Illustrates which part of the page could not be read.
export function BlurredPagePreview({ note }: { note: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: 22, height: HEIGHT, borderRadius: 8, borderWidth: 1, borderColor: colors.hairline, overflow: 'hidden' }}>
      {Array.from({ length: Math.floor(HEIGHT / LINE_SPACING) }, (_, index) => (
        <View
          key={index}
          style={{ position: 'absolute', left: 0, right: 0, top: (index + 1) * LINE_SPACING, height: 1, backgroundColor: colors.hairlineFaint }}
        />
      ))}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 64,
          backgroundColor: colors.chip,
          borderTopWidth: 1,
          borderTopColor: colors.hairline,
          borderStyle: 'dashed',
        }}
      />
      <Text variant="monoMicro" tone="muted" style={{ position: 'absolute', left: 12, bottom: 22 }}>
        {note}
      </Text>
    </View>
  );
}
