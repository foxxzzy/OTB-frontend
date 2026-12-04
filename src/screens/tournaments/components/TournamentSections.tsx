import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { describeSection } from '@/features/tournaments/formatTournament';
import type { TournamentSection } from '@/features/tournaments/tournamentTypes';
import { layout, useTheme } from '@/styles';

// Eligibility for the user's own rating is worked out by the BFF later; until
// then each section's rules are shown as published.
export function TournamentSections({ sections }: { sections: TournamentSection[] }) {
  const { colors } = useTheme();

  return (
    <View style={{ marginTop: 22, paddingHorizontal: layout.screenGutter }}>
      <Text variant="sectionLabel" style={{ marginBottom: 6 }}>
        Sections
      </Text>
      {sections.map((section) => (
        <View
          key={section.name}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingVertical: 11,
            borderBottomWidth: 1,
            borderBottomColor: colors.hairlineFaint,
          }}
        >
          <Text variant="bodyStrong" style={{ fontSize: 14 }}>
            {section.name}
          </Text>
          <Text variant="footnote" tone="muted">
            {describeSection(section)}
          </Text>
        </View>
      ))}
    </View>
  );
}
