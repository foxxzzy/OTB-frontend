import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';

// Fallback when none of the candidates is right. Move validation will be
// added with real game state; the shell accepts any input.
export function ManualMoveEntry({ onSubmit }: { onSubmit: () => void }) {
  return (
    <DividedSection spacing={14} style={{ paddingTop: 14 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextField size="compact" placeholder="Type the move" monospace autoCapitalize="none" autoCorrect={false} />
        <Button variant="secondary" size="small" label="Use this" onPress={onSubmit} />
      </View>
      <Text variant="micro" tone="muted" style={{ fontSize: 12, marginTop: 9 }}>
        Only legal moves in this position are accepted.
      </Text>
    </DividedSection>
  );
}
