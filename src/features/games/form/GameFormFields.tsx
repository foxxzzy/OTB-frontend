import { useState } from 'react';
import { View } from 'react-native';

import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { TextField } from '@/components/ui/TextField';
import { DateField } from '@/components/ui/DateField';
import { Text } from '@/components/ui/Text';
import { todayIsoDate } from '@/utils/formatDate';
import { opponentChoiceHandle, opponentChoiceName } from '@/features/players/opponentChoice';

import { FieldGroup } from './FieldGroup';
import type { GameFormValues } from './gameForm';
import { OpponentField } from './OpponentField';
import { OpponentPickerSheet } from './OpponentPickerSheet';
import type {FormValidation} from '@/hooks/useFormValidation';

interface GameFormFieldsProps {
  values: GameFormValues;
  onChange: (changes: Partial<GameFormValues>) => void;
  disabled?: boolean;
  /** The hand-entered ECO field; hidden when the opening comes from moves. */
  showEco?: boolean;
  validation?:FormValidation<keyof GameFormValues>;
}

/** A game's details and result, shared by manual entry, editing and scanning. */
export function GameFormFields({ values, onChange, disabled = false, showEco = true,validation }: GameFormFieldsProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  return (
    <View style={{ gap: 18 }}>
      <FieldGroup label="Opponent" required {...validation?.field('opponent')}>
        <OpponentField
          name={values.opponent ? opponentChoiceName(values.opponent) : null}
          handle={values.opponent ? opponentChoiceHandle(values.opponent) : null}
          onPress={() => setIsPickerOpen(true)}
          disabled={disabled}
        />
      </FieldGroup>
      <FieldGroup label="You played">
        <SegmentedControl
          fill
          options={[
            { value: 'white', label: 'White' },
            { value: 'black', label: 'Black' },
          ]}
          value={values.colour}
          onChange={(colour) => onChange({ colour })}
        />
      </FieldGroup>
      <FieldGroup label="Result">
        <SegmentedControl
          fill
          options={[
            { value: 'win', label: 'Won' },
            { value: 'draw', label: 'Drew' },
            { value: 'loss', label: 'Lost' },
          ]}
          value={values.outcome}
          onChange={(outcome) => onChange({ outcome })}
        />
      </FieldGroup>
      <DateField
        label="Date"
        allowPast
        required {...validation?.field('playedOn')}
        value={values.playedOn}
        onChange={(playedOn) => onChange({ playedOn })}
        maximum={todayIsoDate()}
        disabled={disabled}
      />
      <TextField
        label="Event"
        labelHint="optional"
        value={values.eventName}
        onChangeText={(eventName) => onChange({ eventName })}
        placeholder="e.g. Surrey County Chess League"
      />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TextField label="Round" labelHint="optional" value={values.round} onChangeText={(round) => onChange({ round })} />
        <TextField
          label="Time control"
          labelHint="optional"
          value={values.timeControl}
          onChangeText={(timeControl) => onChange({ timeControl })}
          placeholder="90+30"
          monospace
        />
      </View>
      <FieldGroup label="Rated">
        <SegmentedControl
          fill
          options={[
            { value: 'none', label: 'Unrated' },
            { value: 'ECF', label: 'ECF' },
            { value: 'FIDE', label: 'FIDE' },
          ]}
          value={values.ratingSystem}
          onChange={(ratingSystem) => onChange({ ratingSystem })}
        />
      </FieldGroup>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TextField
          label="Your rating"
          {...validation?.field('playerRating')}
          labelHint="optional"
          value={values.playerRating}
          onChangeText={(playerRating) => onChange({ playerRating })}
          keyboardType="number-pad"
          monospace
        />
        <TextField
          label="Their rating"
          {...validation?.field('opponentRating')}
          labelHint="optional"
          value={values.opponentRating}
          onChangeText={(opponentRating) => onChange({ opponentRating })}
          keyboardType="number-pad"
          monospace
        />
      </View>
      {showEco && (
        <TextField
          label="Opening (ECO)"
          {...validation?.field('eco')}
          labelHint="optional"
          value={values.eco}
          onChangeText={(eco) => onChange({ eco })}
          placeholder="B90"
          autoCapitalize="characters"
          autoCorrect={false}
          monospace
        />
      )}

      <OpponentPickerSheet
        visible={isPickerOpen}
        selected={values.opponent}
        onClose={() => setIsPickerOpen(false)}
        onSelect={(opponent) => {
          onChange({ opponent });
          setIsPickerOpen(false);
        }}
      />
    </View>
  );
}
