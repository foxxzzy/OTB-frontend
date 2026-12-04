import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useBreakpoint } from '@/hooks/useBreakpoint';

interface TwoColumnLayoutProps {
  /** Introductory content: above the board on phones, top of the side column on wide screens. */
  lead?: ReactNode;
  /** The board column. */
  primary: ReactNode;
  /** Supporting content (moves, details, commentary). */
  secondary: ReactNode;
}

// Phones stack everything exactly as in the design. On wide screens the
// board sits beside its supporting content so it stays visible while the
// user reads, instead of scrolling away.
export function TwoColumnLayout({ lead, primary, secondary }: TwoColumnLayoutProps) {
  const isWide = useBreakpoint() === 'expanded';

  if (!isWide) {
    return (
      <View>
        {lead}
        {primary}
        {secondary}
      </View>
    );
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <View style={{ flex: 11, minWidth: 0 }}>{primary}</View>
      <View style={{ flex: 9, minWidth: 0 }}>
        {lead}
        {secondary}
      </View>
    </View>
  );
}
