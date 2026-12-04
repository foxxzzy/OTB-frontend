import { Text } from '@/components/ui/Text';

import { OUTCOME_LABELS } from '../gameOutcome';
import type { GameOutcome } from '../gameTypes';

const OUTCOME_TONE = { win: 'win', draw: 'secondary', loss: 'loss' } as const;

interface OutcomeLabelProps {
  outcome: GameOutcome;
  size?: 'small' | 'regular';
}

/** "Win", "Draw" or "Loss" in the matching colour. */
export function OutcomeLabel({ outcome, size = 'small' }: OutcomeLabelProps) {
  const fontSize = size === 'small' ? 11 : 12;
  return (
    <Text variant="sectionLabel" tone={OUTCOME_TONE[outcome]} align="right" style={{ fontSize, lineHeight: fontSize + 2 }}>
      {OUTCOME_LABELS[outcome]}
    </Text>
  );
}
