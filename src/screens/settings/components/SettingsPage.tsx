import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Text } from '@/components/ui/Text';
import { layout } from '@/styles';

interface SettingsPageProps {
  title: string;
  /** One or two sentences explaining what the page controls. */
  intro?: string;
  footer?: ReactNode;
  children: ReactNode;
}

/** Shared frame for every page under Settings. */
export function SettingsPage({ title, intro, footer, children }: SettingsPageProps) {
  return (
    <Screen header={<ScreenHeader backLabel="Settings" />} footer={footer}>
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 8 }}>
        <Text variant="pageTitle" accessibilityRole="header">
          {title}
        </Text>
        {intro ? (
          <Text variant="caption" tone="muted" style={{ marginTop: 6, maxWidth: 480 }}>
            {intro}
          </Text>
        ) : null}
      </View>
      {children}
    </Screen>
  );
}
