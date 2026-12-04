import { DividedSection } from '@/components/layout/DividedSection';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { Text } from '@/components/ui/Text';
import type { Tendency } from '@/features/games/gameStats';

export function OpponentTendencies({ tendencies }: { tendencies: Tendency[] }) {
  return (
    <DividedSection>
      <Text variant="sectionLabel">What they play</Text>
      {tendencies.map((tendency, index) => (
        <KeyValueRow
          key={tendency.label}
          label={tendency.label}
          value={tendency.value}
          monospaceValue
          isLast={index === tendencies.length - 1}
        />
      ))}
    </DividedSection>
  );
}
