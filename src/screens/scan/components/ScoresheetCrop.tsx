import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { fontFamily, layout, useTheme } from '@/styles';

interface ScoresheetCropProps {
  writtenText: string;
  page: number;
}

// Stand-in for the cropped image of the handwritten move.
export function ScoresheetCrop({ writtenText, page }: ScoresheetCropProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        marginHorizontal: layout.screenGutter,
        marginTop: 18,
        height: 92,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.hairline,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <Text
        tone="secondary"
        style={{ fontFamily: fontFamily.regular, fontSize: 30, lineHeight: 36, fontStyle: 'italic', opacity: 0.55, transform: [{ rotate: '-3deg' }] }}
      >
        {writtenText}
      </Text>
      <Text variant="monoMicro" tone="muted" style={{ position: 'absolute', left: 10, top: 8, fontSize: 10 }}>
        scoresheet crop · page {page}
      </Text>
    </View>
  );
}
