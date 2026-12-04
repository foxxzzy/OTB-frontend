import { View } from 'react-native';

import { useTheme } from '@/styles';

import type { PieceColour } from '../gameTypes';

interface ColourMarkerProps {
  colour: PieceColour;
  size?: number;
  /** Border colour when drawn over an avatar (matches the screen background). */
  outlineColor?: string;
}

/** Small square showing which colour a player had. */
export function ColourMarker({ colour, size = 15, outlineColor }: ColourMarkerProps) {
  const { colors, scheme } = useTheme();
  // The design's dark outline for Black vanishes on the dark theme background.
  const blackOutline = scheme === 'dark' ? colors.hairline : 'rgba(23,21,15,0.25)';
  return (
    <View
      accessibilityLabel={colour === 'white' ? 'White' : 'Black'}
      style={{
        width: size,
        height: size,
        borderRadius: size <= 13 ? 4 : 3,
        backgroundColor: colour === 'white' ? colors.whitePiece : colors.blackPiece,
        borderWidth: outlineColor ? 1.5 : 1,
        borderColor: outlineColor ?? (colour === 'white' ? colors.hairline : blackOutline),
      }}
    />
  );
}
