import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';

import { ECF_CODE_HINT, RATING_NOTE, type ChessIdErrors } from '../chessIds';

export interface ChessIdValues {
  ecfCode: string;
  fideId: string;
}

interface ChessIdFieldsProps {
  values: ChessIdValues;
  onChange: (changes: Partial<ChessIdValues>) => void;
  errors: ChessIdErrors;
  editable?: boolean;
}

/** ECF code and FIDE ID inputs, ECF required and FIDE optional, with why they matter. */
export function ChessIdFields({ values, onChange, errors, editable = true }: ChessIdFieldsProps) {
  return (
    <View style={{ gap: 18 }}>
      <View>
        <TextField
          label="ECF rating code"
          required
          value={values.ecfCode}
          onChangeText={(ecfCode) => onChange({ ecfCode })}
          placeholder="123456A"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          editable={editable}
          monospace
        />
        <Text variant="micro" tone={errors.ecfCode ? 'loss' : 'muted'} style={{ marginTop: 6 }}>
          {errors.ecfCode ?? `On the ECF rating database: ${ECF_CODE_HINT}. Not your membership number.`}
        </Text>
      </View>
      <View>
        <TextField
          label="FIDE ID"
          labelHint="optional"
          value={values.fideId}
          onChangeText={(fideId) => onChange({ fideId })}
          placeholder="400123456"
          keyboardType="number-pad"
          maxLength={12}
          editable={editable}
          monospace
        />
        {errors.fideId && (
          <Text variant="micro" tone="loss" style={{ marginTop: 6 }}>
            {errors.fideId}
          </Text>
        )}
      </View>
      <Text variant="detail" tone="secondary">
        {RATING_NOTE}
      </Text>
    </View>
  );
}
