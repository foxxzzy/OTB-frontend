import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { Text } from '@/components/ui/Text';
import type { EngineEvaluationState } from '@/features/analysis/engine';
import { formatLine, formatScore } from '@/features/analysis/formatEngine';

/** Evaluation, best move and principal variation for the position on the board. */
export function EngineSection({ engine }: { engine: EngineEvaluationState }) {
  const { evaluation, status } = engine;

  return (
    <DividedSection spacing={18} style={{ paddingTop: 14 }}>
      <SectionHeader title="Engine" aside="Stockfish 18 · on this device" />
      {status === 'failed' ? (
        <Text variant="detail" tone="muted" style={{ marginTop: 10 }}>
          The engine couldn’t start on this device. The board and moves still work.
        </Text>
      ) : !evaluation ? (
        <Text variant="detail" tone="muted" style={{ marginTop: 10 }}>
          {status === 'starting' ? 'Starting the engine…' : 'Thinking…'}
        </Text>
      ) : (
        <View style={{ marginTop: 6 }}>
          <KeyValueRow
            label="Evaluation"
            value={evaluation.depth > 0 ? `${formatScore(evaluation)}  ·  depth ${evaluation.depth}` : formatScore(evaluation)}
            monospaceValue
          />
          {evaluation.bestMove ? (
            <>
              <KeyValueRow label="Best move" value={evaluation.bestMove} monospaceValue />
              <View style={{ paddingVertical: 9 }}>
                <Text variant="detail" tone="muted">
                  Best line
                </Text>
                <Text variant="mono" style={{ marginTop: 4 }}>
                  {formatLine(evaluation.fen, evaluation.principalVariation)}
                </Text>
              </View>
            </>
          ) : (
            <KeyValueRow label="Best move" value="Game over" isLast />
          )}
        </View>
      )}
    </DividedSection>
  );
}
