import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { layout } from '@/styles';

interface SectionHeaderProps {
  title: string;
  /** Muted text on the right, e.g. "Sunday" or "last 8". */
  aside?: string;
  asideMonospace?: boolean;
  /** Link-style action on the right, e.g. "All games". Takes precedence over `aside`. */
  action?: { label: string; onPress: () => void };
  /** Adds the screen gutter; use when the header sits above a full-bleed list. */
  inset?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeader({ title, aside, asideMonospace = false, action, inset = false, style }: SectionHeaderProps) {
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: action ? 'center' : 'baseline',
          justifyContent: 'space-between',
          paddingHorizontal: inset ? layout.screenGutter : 0,
          minHeight: action ? 44 : undefined,
        },
        style,
      ]}
    >
      <Text variant="sectionLabel" accessibilityRole="header">
        {title}
      </Text>
      {action ? (
        <Button variant="link" label={action.label} onPress={action.onPress} />
      ) : aside ? (
        <Text variant={asideMonospace ? 'monoSmall' : 'footnote'} tone="muted" style={{ fontSize: 12 }}>
          {aside}
        </Text>
      ) : null}
    </View>
  );
}
