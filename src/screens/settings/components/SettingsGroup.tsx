import type { ReactNode } from 'react';
import { View } from 'react-native';

import { SectionHeader } from '@/components/layout/SectionHeader';
import { Text } from '@/components/ui/Text';
import { layout } from '@/styles';

interface SettingsGroupProps {
  title?: string;
  /** Explanation shown under the rows. */
  note?: string;
  children: ReactNode;
}

/** A titled block of full-width settings rows. */
export function SettingsGroup({ title, note, children }: SettingsGroupProps) {
  return (
    <View style={{ marginTop: 24 }}>
      {title && <SectionHeader title={title} inset style={{ paddingBottom: 6 }} />}
      {children}
      {note ? (
        <Text variant="footnote" tone="muted" style={{ paddingHorizontal: layout.screenGutter, marginTop: 8 }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}
