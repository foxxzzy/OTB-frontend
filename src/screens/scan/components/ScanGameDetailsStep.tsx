import { useState } from 'react';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { emptyGameForm, gameFormErrors, toGameInput, type GameFormValues } from '@/features/games/form/gameForm';
import {useFormValidation} from '@/hooks/useFormValidation';
import { GameFormFields } from '@/features/games/form/GameFormFields';
import type { GameInput } from '@/features/games/gameTypes';
import { todayIsoDate } from '@/utils/formatDate';
import { pluralize } from '@/utils/pluralize';

interface ScanGameDetailsStepProps {
  pageCount: number;
  isSaving: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: (input: GameInput) => void;
}

/**
 * Second step of scanning a new game: the details the moves can't tell us,
 * entered exactly as for a game added by hand. They are sent with the photos;
 * the service rejects a game without them.
 */
export function ScanGameDetailsStep({ pageCount, isSaving, error, onBack, onSubmit }: ScanGameDetailsStepProps) {
  const [values, setValues] = useState<GameFormValues>(() => emptyGameForm(todayIsoDate()));
  const [formError, setFormError] = useState<string | null>(null);
  const message = formError ?? error;
  const validation=useFormValidation(gameFormErrors(values,todayIsoDate(),{includeEco:false}));

  const submit = () => {
    if (isSaving) return;
    if(!validation.validate())return;
    // The opening comes from the scanned moves once they are confirmed.
    const parsed = toGameInput(values, todayIsoDate(), { includeEco: false });
    if (!parsed.ok) return setFormError(parsed.message);
    onSubmit(parsed.input);
  };

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backLabel="Photos" onBack={onBack} />}
      actions={
        <>
          {message && (
            <Text variant="detail" tone="loss" accessibilityRole="alert" style={{ marginBottom: 6 }}>
              {message}
            </Text>
          )}
          <Button label={isSaving ? 'Sending…' : 'Add game'} onPress={submit} disabled={isSaving} />
        </>
      }
    >
      <Text variant="screenTitle" accessibilityRole="header">
        Game details
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        {pluralize(pageCount, 'page')} ready. The moves come from the scoresheet; tell us the rest.
      </Text>
      <GameFormFields
        values={values}
        onChange={(changes) => {
          setValues((current) => ({ ...current, ...changes }));
          setFormError(null);
        }}
        disabled={isSaving}
        showEco={false}
        validation={validation}
      />
    </FocusedScreen>
  );
}
