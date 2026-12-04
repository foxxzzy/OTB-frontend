import { Image, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/styles';

const CORNER_SIZE = 34;
const CORNER_WIDTH = 2.5;
const LINE_SPACING = 22;
const LINE_COUNT = 40;

type Corner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
const CORNERS: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];

// Framed area with corner guides. Shows the page just taken, or a ruled
// placeholder before the first photo (capture itself uses the system camera).
export function Viewfinder({ imageUri }: { imageUri?: string }) {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
      <View style={{ width: '100%', aspectRatio: 0.74, maxHeight: '100%', alignSelf: 'center' }}>
        {/* Ruled lines are clipped to the frame; the corner guides deliberately overhang it. */}
        <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 4, backgroundColor: colors.camera.viewfinder, overflow: 'hidden' }}>
          {Array.from({ length: LINE_COUNT }, (_, index) => (
            <View
              key={index}
              style={{ position: 'absolute', left: 0, right: 0, top: (index + 1) * LINE_SPACING, height: 1, backgroundColor: 'rgba(245,242,234,0.07)' }}
            />
          ))}
          {imageUri && (
            <Image
              source={{ uri: imageUri }}
              accessibilityLabel="Latest scoresheet page"
              resizeMode="cover"
              style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            />
          )}
        </View>
        {CORNERS.map((corner) => (
          <View
            key={corner}
            style={{
              position: 'absolute',
              width: CORNER_SIZE,
              height: CORNER_SIZE,
              borderColor: colors.camera.text,
              ...(corner.startsWith('top') ? { top: -2, borderTopWidth: CORNER_WIDTH } : { bottom: -2, borderBottomWidth: CORNER_WIDTH }),
              ...(corner.endsWith('Left') ? { left: -2, borderLeftWidth: CORNER_WIDTH } : { right: -2, borderRightWidth: CORNER_WIDTH }),
            }}
          />
        ))}
        {!imageUri && (
          <Text variant="monoMicro" color="rgba(245,242,234,0.35)" style={{ position: 'absolute', left: 14, top: 14, fontSize: 10 }}>
            scoresheet
          </Text>
        )}
      </View>
    </View>
  );
}
