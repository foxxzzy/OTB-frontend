import { useRef, useState } from 'react';
import { View, type TextInput } from 'react-native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useAuth } from '@/features/auth/useAuth';

// Reached only from a password reset link: the link signs the user in for
// this one purpose, and the navigator shows nothing else until they choose a
// new password (then the app opens) or cancel (then they are signed out).
export function ResetPasswordScreen() {
  const { updatePassword, cancelPasswordRecovery } = useAuth();
  const showToast = useToast();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const confirmationRef = useRef<import('react').ComponentRef<typeof TextInput>>(null);

  const save = async () => {
    if (!password) return setError('Enter a new password.');
    if (password !== confirmation) return setError('The passwords don’t match.');
    setIsSaving(true);
    setError(null);
    const result = await updatePassword(password);
    if (result.ok) {
      showToast('Password updated');
    } else {
      setIsSaving(false);
      setError(result.message);
    }
  };

  const clearError = () => setError(null);

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backLabel="Cancel" backVariant="plain" onBack={() => void cancelPasswordRecovery()} />}
      actions={<Button label={isSaving ? 'Saving…' : 'Save new password'} onPress={save} disabled={isSaving} />}
    >
      <Text variant="screenTitle" accessibilityRole="header">
        Choose a new password
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        You’ll use it the next time you sign in.
      </Text>
      <View style={{ gap: 18 }}>
        <TextField
          label="New password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearError();
          }}
          editable={!isSaving}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmationRef.current?.focus()}
          submitBehavior="submit"
        />
        <TextField
          ref={confirmationRef}
          label="Confirm new password"
          value={confirmation}
          onChangeText={(value) => {
            setConfirmation(value);
            clearError();
          }}
          editable={!isSaving}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={save}
        />
      </View>
      {error && (
        <Text variant="detail" tone="loss" accessibilityRole="alert" style={{ marginTop: 10 }}>
          {error}
        </Text>
      )}
    </FocusedScreen>
  );
}
