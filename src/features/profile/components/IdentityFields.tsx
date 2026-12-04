import {joinDisplayName} from '../usernames';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';

import { normaliseUsername, validateUsername, USERNAME_MAX, USERNAME_RULES, formatUsername } from '../usernames';
import type {FormValidation} from '@/hooks/useFormValidation';
import type { UsernameStatus } from '../useUsernameStatus';

export interface IdentityValues {
  username: string;
  firstName: string;
  lastName: string;
}
export function identityFieldErrors(values:IdentityValues) {
  const name=joinDisplayName(values);
  return {username:validateUsername(normaliseUsername(values.username)) ?? undefined,
    firstName:values.firstName.trim()?undefined:'Enter your first name.',lastName:values.lastName.trim()?(name.ok?undefined:name.message):'Enter your last name.'};
}

interface IdentityFieldsProps {
  values: IdentityValues;
  onChange: (changes: Partial<IdentityValues>) => void;
  usernameStatus: UsernameStatus;
  editable?: boolean;
  onSubmitEditing?: () => void;
  validation?:FormValidation<keyof IdentityValues>;
}

/** Username (unique, checked as you type) and first and last name, all required. */
export function IdentityFields({ values, onChange, usernameStatus, editable = true, onSubmitEditing,validation }: IdentityFieldsProps) {
  const hint = describeStatus(usernameStatus, normaliseUsername(values.username));
  return (
    <View style={{ gap: 18 }}>
      <View>
        <TextField
          label="Username"
          required {...validation?.field('username')}
          labelHint="how opponents find you"
          value={values.username}
          onChangeText={(username) => onChange({ username })}
          placeholder="e.g. jsmith"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          maxLength={USERNAME_MAX + 1}
          editable={editable}
          returnKeyType="next"
        />
        <Text variant="micro" tone={hint.tone} accessibilityLiveRegion="polite" style={{ marginTop: 6 }}>
          {hint.text}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TextField
          label="First name"
          required {...validation?.field('firstName')}
          value={values.firstName}
          onChangeText={(firstName) => onChange({ firstName })}
          autoComplete="given-name"
          textContentType="givenName"
          autoCapitalize="words"
          maxLength={40}
          editable={editable}
          returnKeyType="next"
        />
        <TextField
          label="Last name"
          required {...validation?.field('lastName')}
          value={values.lastName}
          onChangeText={(lastName) => onChange({ lastName })}
          autoComplete="family-name"
          textContentType="familyName"
          autoCapitalize="words"
          maxLength={40}
          editable={editable}
          returnKeyType="next"
          onSubmitEditing={onSubmitEditing}
        />
      </View>
    </View>
  );
}

function describeStatus(status: UsernameStatus, username: string): { text: string; tone: 'muted' | 'loss' | 'win' } {
  switch (status.state) {
    case 'empty':
    case 'unchanged':
      return { text: `${USERNAME_RULES}.`, tone: 'muted' };
    case 'invalid':
      return { text: status.message, tone: 'loss' };
    case 'error':
      return { text: 'We couldn’t check this username yet; we’ll check it when you save.', tone: 'muted' };
    case 'checking':
      return { text: 'Checking…', tone: 'muted' };
    case 'available':
      return { text: `${formatUsername(username)} is available.`, tone: 'win' };
    case 'taken':
      return { text: `${formatUsername(username)} is taken. Try another.`, tone: 'loss' };
  }
}
