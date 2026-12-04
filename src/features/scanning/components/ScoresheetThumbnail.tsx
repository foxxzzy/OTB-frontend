import { View } from 'react-native';

import { useTheme } from '@/styles';

const LINE_SPACING = 6;

interface ScoresheetThumbnailProps {
  /** `camera` is the light-on-dark variant used over the viewfinder. */
  appearance?: 'default' | 'camera';
  width?: number;
  height?: number;
}

/** Ruled-paper placeholder for a scoresheet page. Real page images arrive with scanning. */
export function ScoresheetThumbnail({ appearance = 'default', width = 34, height = 44 }: ScoresheetThumbnailProps) {
  const { colors } = useTheme();
  const isCamera = appearance === 'camera';
  const lineColor = isCamera ? 'rgba(245,242,234,0.14)' : colors.hairlineFaint;
  const lineCount = Math.floor(height / LINE_SPACING);

  return (
    <View
      style={{
        width,
        height,
        borderRadius: isCamera ? 3 : 2,
        borderWidth: 1,
        borderColor: isCamera ? colors.camera.border : colors.hairline,
        overflow: 'hidden',
      }}
    >
      {Array.from({ length: lineCount }, (_, index) => (
        <View
          key={index}
          style={{ position: 'absolute', left: 0, right: 0, top: (index + 1) * LINE_SPACING, height: 1, backgroundColor: lineColor }}
        />
      ))}
    </View>
  );
}
