import { useRef, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { deleteFixture } from '@/features/club/fixtureRepository';
import type { LeagueFixture } from '@/features/club/fixtureTypes';
import { getErrorMessage } from '@/lib/supabase/dataErrors';

/** Inline confirmation also works inside the edit sheet, without stacking modals. */
export function FixtureDeleteAction({ fixture, onDeleted }: { fixture: LeagueFixture; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reviewed,setReviewed]=useState<LeagueFixture|null>(null);
  const pending = useRef(false);
  if (!fixture.canManage) return null;
  const remove = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await deleteFixture(reviewed ?? fixture);
      onDeleted();
    } catch (failure) {
      setError(getErrorMessage(failure, 'Couldn’t delete fixture. Reload it and try again.'));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return <View style={{ gap: 12 }}>
    {!confirming ? <Button multiline label="Delete fixture" variant="destructive" onPress={() => {setReviewed(fixture);setConfirming(true);}} /> : <>
      <Text variant="bodyStrong">Delete {(reviewed ?? fixture).teamName} vs {(reviewed ?? fixture).opponent}?</Text>
      <Text tone="secondary">This permanently removes the fixture, selections and availability replies.</Text>
      <Text tone="secondary">Recorded games and analyses stay unchanged.</Text>
      {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
      <Button multiline label={busy ? 'Deleting…' : 'Delete fixture permanently'} variant="destructive" disabled={busy} onPress={remove} />
      <Button label="Keep fixture" variant="secondary" disabled={busy} onPress={() => { setConfirming(false); setError(''); }} />
    </>}
  </View>;
}
