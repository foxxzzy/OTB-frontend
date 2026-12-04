import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';
import { Text } from '@/components/ui/Text';
import type { OpeningMatch } from '@/features/openings/openingTypes';

interface OpeningSectionProps {
  opening: OpeningMatch | null;
  onJumpToEndOfTheory: (ply: number) => void;
}

/** The opening identified from the game's moves (local ECO data, no engine). */
export function OpeningSection({ opening, onJumpToEndOfTheory }: OpeningSectionProps) {
  return (
    <DividedSection spacing={18} style={{ paddingTop: 14 }}>
      <SectionHeader title="Opening" />
      {opening ? (
        <View style={{ marginTop: 10, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Tag label={opening.eco} monospace />
            <Text variant="rowTitleMedium" numberOfLines={2} style={{ flexShrink: 1 }}>
              {opening.name}
            </Text>
          </View>
          {opening.variation && (
            <Text variant="detail" tone="secondary">
              {opening.variation}
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
            <Text variant="detail" tone="muted">
              Known theory until move {Math.ceil(opening.matchedPly / 2)}
            </Text>
            <Button variant="link" label="Go there" onPress={() => onJumpToEndOfTheory(opening.matchedPly)} />
          </View>
        </View>
      ) : (
        <Text variant="detail" tone="muted" style={{ marginTop: 10 }}>
          This game’s opening isn’t in the opening database.
        </Text>
      )}
    </DividedSection>
  );
}
