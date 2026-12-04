import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { useTheme } from '@/styles';
import type { RatingHistoryPoint } from '@/features/ecf/ecfTypes';
import { ratingChartCoordinates } from '@/features/ecf/ratingHistory';

const HEIGHT = 92;

/** Rating line over time, scaled to fill the available width. */
export function RatingChart({ points, label = 'Standard' }: { points: RatingHistoryPoint[]; label?: string }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);

  const coordinates = ratingChartCoordinates(points, width, HEIGHT);
  const last = coordinates[coordinates.length - 1];

  return (
    <View
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: HEIGHT, marginTop: 14 }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={points.length ? `ECF ${label} rating history, from ${points[0].rating} to ${points[points.length - 1].rating}` : 'No rating history'}
    >
      {width > 0 && last && (
        <Svg width={width} height={HEIGHT} style={{ overflow: 'visible' }}>
          <Line x1={0} y1={HEIGHT - 1} x2={width} y2={HEIGHT - 1} stroke={colors.hairline} strokeWidth={1} />
          <Polyline
            points={coordinates.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
            fill="none"
            stroke={colors.accent}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Circle cx={last.x} cy={last.y} r={3.5} fill={colors.copper} />
        </Svg>
      )}
    </View>
  );
}
