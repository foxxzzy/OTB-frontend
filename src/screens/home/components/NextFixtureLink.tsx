import { useNavigation } from '@react-navigation/native';
import { Pressable, View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { Chevron } from '@/components/ui/Chevron';
import { Text } from '@/components/ui/Text';
import { nextFixture } from '@/mocks/club'; // Replace with the user's next team fixture.

export function NextFixtureLink() {
  const navigation = useNavigation();
  const fixture = nextFixture;

  return (
    <DividedSection>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('Fixture', { fixtureId: fixture.id })}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          minHeight: 44,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <View style={{ flexShrink: 1 }}>
          <Text variant="rowTitle" style={{ fontSize: 14 }}>
            {fixture.homeTeam} vs {fixture.awayTeam}
          </Text>
          <Text variant="footnote" tone="muted" style={{ marginTop: 3 }}>
            {fixture.dayLabel} {fixture.startTime} · you are on board {fixture.yourBoard}
          </Text>
        </View>
        <Chevron />
      </Pressable>
    </DividedSection>
  );
}
