import {FormScrollView} from '@/components/ui/FormField';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { setGameMoves } from '@/features/games/gameRepository';
import type { Game } from '@/features/games/gameTypes';
import { readPgnForGame } from '@/features/games/pgn';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import {useFormValidation} from '@/hooks/useFormValidation';

interface ImportPgnSheetProps {
  visible: boolean;
  game: Game;
  onClose: () => void;
  onSaved: () => void;
}

/** Paste a PGN to give a hand-entered game its moves (or replace them). */
export function ImportPgnSheet({ visible, game, onClose, onSaved }: ImportPgnSheetProps) {
  const [pgn, setPgn] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasMoves = game.moves.length > 0;
  const validation=useFormValidation({pgn:pgn.trim()?undefined:'Paste the game’s PGN.'});

  useEffect(() => {
    if (visible) {
      validation.reset();
      setPgn('');
      setError(null);
    }
  }, [visible]);

  const save = async () => {
    if(isSaving || !validation.validate())return;
    const parsed = readPgnForGame(pgn, game);
    if (!parsed.ok) return setError(parsed.message);

    setIsSaving(true);
    setError(null);
    try {
      await setGameMoves(game.id, parsed.moves);
      onSaved();
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'We couldn’t save these moves.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={hasMoves ? 'Replace moves from PGN' : 'Add moves from PGN'}>
      <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{flexShrink:1}}><Text variant="body" tone="secondary" style={{ marginTop: 6 }}>
        {hasMoves
          ? 'The game’s current moves will be replaced. The details you entered stay as they are.'
          : 'Paste the game’s PGN. Only the moves are used; the details you entered stay as they are.'}
      </Text>
      <View style={{ marginTop: 14, gap: 10 }}>
        <TextField
          label="PGN" required {...validation.field('pgn')}
          value={pgn}
          onChangeText={(text) => {
            setPgn(text);
            setError(null);
          }}
          placeholder={'1. e4 c5 2. Nf3 d6 …'}
          accessibilityLabel="PGN"
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isSaving}
          monospace
        />
        {error && (
          <Text variant="detail" tone="loss" accessibilityRole="alert">
            {error}
          </Text>
        )}
        <Button label={isSaving ? 'Saving…' : 'Save moves'} onPress={save} disabled={isSaving} />
      </View></FormScrollView>
    </BottomSheet>
  );
}
