import { DividedSection } from '@/components/layout/DividedSection';
import { Text } from '@/components/ui/Text';

export function NoGamesTogether({ firstName }: { firstName: string }) {
  return (
    <DividedSection style={{ paddingTop: 22 }}>
      <Text variant="rowTitle" style={{ fontSize: 14 }}>
        You haven't played yet
      </Text>
      <Text variant="caption" tone="muted" style={{ marginTop: 7, maxWidth: 320 }}>
        Once you record a game against {firstName}, their openings and results appear here.
      </Text>
    </DividedSection>
  );
}
