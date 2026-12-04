import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { Variation } from '@/features/analysis/analysisLine';
import { formatLine } from '@/features/analysis/formatEngine';
import { formatPlyLabel, type ReplayPosition } from '@/features/games/gameReplay';
import { layout, makeStyles } from '@/styles';

interface VariationBarProps {
  variation: Variation;
  firstPly?:number;
  /** The game position the variation branched from. */
  branch: ReplayPosition;
  onBackToGame: () => void;
}

/** Shown while the user is playing their own moves instead of the game's. */
export function VariationBar({ variation, branch, onBackToGame,firstPly=1 }: VariationBarProps) {
  const styles = useStyles();
  const line = formatLine(branch.fen, variation.positions.map((position) => position.san ?? ''));
  const returnLabel = branch.ply === 0 ? 'the start' : formatPlyLabel(branch,firstPly);

  return (
    <View style={styles.bar}>
      <Text variant="micro" tone="muted">
        Your line, not played in the game
      </Text>
      <Text variant="mono" numberOfLines={2} style={{ marginTop: 3 }}>
        {line}
      </Text>
      <Button variant="secondary" size="small" label={`Back to game · ${returnLabel}`} onPress={onBackToGame} style={{ marginTop: 10 }} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    marginHorizontal: layout.screenGutter,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    backgroundColor: theme.colors.surface,
  },
}));
