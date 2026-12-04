import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { OpponentPickerSheet } from '@/features/games/form/OpponentPickerSheet';
import type { OpponentChoice } from '@/features/players/opponentChoice';
import { linkManualOpponent } from '@/features/players/playerRepository';
import type { Player } from '@/features/players/playerTypes';
import { formatUsername } from '@/features/profile/usernames';
import { getErrorMessage } from '@/lib/supabase/dataErrors';

type AccountChoice = Extract<OpponentChoice, { kind: 'user' }>;

export function LinkPlayerAccountSheet({ visible, player, gameCount, onClose, onLinked }: {
  visible: boolean;
  player: Player;
  gameCount: number;
  onClose: () => void;
  onLinked: () => void;
}) {
  const [account, setAccount] = useState<AccountChoice | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) { setAccount(null); setError(null); }
  }, [visible, player.id]);

  const save = async () => {
    if (!account || saving) return;
    setSaving(true);
    setError(null);
    try {
      await linkManualOpponent(player.id, account.username);
      onLinked();
    } catch (cause) {
      setError(getErrorMessage(cause, 'We couldn’t link this opponent.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmation = account ? (
    <ScrollView style={{ flexShrink: 1 }}>
      <View style={{ marginTop: 12, gap: 14 }}>
        <Text variant="bodyStrong">{player.name} → {account.displayName}</Text>
        <Text tone="accent">{formatUsername(account.username)}</Text>
        <Text>Link all {gameCount} {gameCount === 1 ? 'recorded game' : 'recorded games'} against {player.name} to this account?</Text>
        <Text tone="secondary">Your moves, results, ECF links and sharing settings stay the same. This only updates your archive; it does not give this account access to your private games.</Text>
        {error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
        <Button label={saving ? 'Linking…' : 'Link to this account'} onPress={save} disabled={saving} />
        <Button label="Choose a different account" variant="link" disabled={saving} onPress={() => { setAccount(null); setError(null); }} />
      </View>
    </ScrollView>
  ) : undefined;
  return (
    <OpponentPickerSheet
      visible={visible}
      mode="accounts"
      selected={null}
      confirmation={confirmation}
      onClose={() => { if (!saving) onClose(); }}
      onSelect={choice => { if (choice.kind === 'user') setAccount(choice); }}
    />
  );
}
