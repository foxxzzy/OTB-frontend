import { View } from 'react-native';

import { Text } from './Text';

interface StatProps {
  value: string | number;
  label: string;
  size?: 'regular' | 'small';
}

/** Large number with a caption underneath, e.g. head-to-head counts. */
export function Stat({ value, label, size = 'regular' }: StatProps) {
  return (
    <View>
      <Text variant="statNumber" style={size === 'small' && { fontSize: 22, lineHeight: 26 }}>
        {value}
      </Text>
      <Text variant="micro" tone="muted" style={{ marginTop: 5, fontSize: size === 'small' ? 11.5 : 12 }}>
        {label}
      </Text>
    </View>
  );
}
