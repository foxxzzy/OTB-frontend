import { View } from 'react-native';

import { useTheme } from '@/styles';

interface ChevronProps {
  direction?: 'left' | 'right' | 'down';
  size?: number;
  color?: string;
  strokeWidth?: number;
}

// The design draws chevrons as two borders of a rotated square.
export function Chevron({ direction = 'right', size = 7, color, strokeWidth = 1.6 }: ChevronProps) {
  const { colors } = useTheme();
  const stroke = color ?? colors.copper;
  const isRight = direction !== 'left';

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{
        width: size,
        height: size,
        borderColor: stroke,
        borderTopWidth: isRight ? strokeWidth : 0,
        borderRightWidth: isRight ? strokeWidth : 0,
        borderLeftWidth: isRight ? 0 : strokeWidth,
        borderBottomWidth: isRight ? 0 : strokeWidth,
        transform: [{ rotate: direction==='down'?'135deg':'45deg' }],
      }}
    />
  );
}
