import {FormScrollView} from '@/components/ui/FormField';
import { useEffect, useState } from 'react';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { renameManualPlayer } from '@/features/players/playerRepository';
import type { Player } from '@/features/players/playerTypes';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import {useFormValidation} from '@/hooks/useFormValidation';

interface RenamePlayerSheetProps {
  visible: boolean;
  player: Player;
  onClose: () => void;
  onRenamed: () => void;
}

export function RenamePlayerSheet({ visible, player, onClose, onRenamed }: RenamePlayerSheetProps) {
  const [name, setName] = useState(player.name);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const validation=useFormValidation({name:name.trim()?undefined:'Enter the player’s name.'});

  useEffect(() => {
    if (visible) {
      validation.reset();
      setName(player.name);
      setError(null);
    }
  }, [visible, player.name]);

  const save = async () => {
    if(isSaving || !validation.validate())return;
    setIsSaving(true);
    setError(null);
    try {
      await renameManualPlayer(player.id, name);
      onRenamed();
    } catch (renameError) {
      setError(getErrorMessage(renameError, 'We couldn’t rename this player.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Rename player">
      <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{flexShrink:1}} contentContainerStyle={{marginTop:10,gap:10}}>
        <TextField label="Player name" required {...validation.field('name')} value={name} onChangeText={setName} autoCapitalize="words" editable={!isSaving} placeholder="Player name" />
        {error && (
          <Text variant="detail" tone="loss">
            {error}
          </Text>
        )}
        <Button label={isSaving ? 'Saving…' : 'Save name'} onPress={save} disabled={isSaving} />
      </FormScrollView>
    </BottomSheet>
  );
}
