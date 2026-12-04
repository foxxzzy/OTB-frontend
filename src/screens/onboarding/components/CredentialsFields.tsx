import { useRef } from 'react';
import { View, type TextInput } from 'react-native';

import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import type {FormValidation} from '@/hooks/useFormValidation';

interface CredentialsFieldsProps {
  email: string;
  onChangeEmail: (email: string) => void;
  password: string;
  onChangePassword: (password: string) => void;
  /** `new` lets password managers offer to generate and save a password. */
  passwordPurpose: 'current' | 'new';
  error: string | null;
  editable: boolean;
  onSubmit: () => void;
  validation?:FormValidation<'email'|'password'>;
}

export function CredentialsFields({
  email,
  onChangeEmail,
  password,
  onChangePassword,
  passwordPurpose,
  error,
  editable,
  onSubmit,
  validation,
}: CredentialsFieldsProps) {
  const passwordRef = useRef<import('react').ComponentRef<typeof TextInput>>(null);
  const isNewPassword = passwordPurpose === 'new';

  return (
    <View style={{ gap: 18 }}>
      <TextField
        testID="auth-email"
        label="Email"
        required {...validation?.field('email')}
        value={email}
        onChangeText={onChangeEmail}
        editable={editable}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        testID="auth-password"
        label="Password"
        required {...validation?.field('password')}
        value={password}
        onChangeText={onChangePassword}
        editable={editable}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={isNewPassword ? 'new-password' : 'current-password'}
        textContentType={isNewPassword ? 'newPassword' : 'password'}
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      {error ? (
        <Text variant="detail" tone="loss" accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
