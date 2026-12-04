import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/useAuth';

// Sends a reset link. The same confirmation is shown whether or not the
// address has an account, so the screen can't be used to find accounts.
export function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = async () => {
    const trimmed = email.trim();
    if (!trimmed) return setError('Enter your email address.');
    setIsSending(true);
    setError(null);
    const result = await requestPasswordReset(trimmed);
    setIsSending(false);
    if (result.ok) setSentTo(trimmed);
    else setError(result.message);
  };

  if (sentTo) {
    return (
      <FocusedScreen
        topSpacing={10}
        header={<ScreenHeader backVariant="plain" />}
        actions={<Button label="Back to sign in" onPress={() => navigation.navigate('SignIn')} />}
      >
        <Text variant="screenTitle" accessibilityRole="header">
          Check your email
        </Text>
        <Text variant="body" tone="muted" style={{ marginTop: 6, maxWidth: 320 }}>
          If {sentTo} has an account, we’ve sent it a link to choose a new password. Open it on this device.
        </Text>
      </FocusedScreen>
    );
  }

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backVariant="plain" />}
      actions={<Button label={isSending ? 'Sending…' : 'Send reset link'} onPress={send} disabled={isSending} />}
    >
      <Text variant="screenTitle" accessibilityRole="header">
        Reset your password
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        Enter the email you signed up with and we’ll send you a link to choose a new password.
      </Text>
      <TextField
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError(null);
        }}
        editable={!isSending}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={send}
      />
      {error && (
        <Text variant="detail" tone="loss" accessibilityRole="alert" style={{ marginTop: 10 }}>
          {error}
        </Text>
      )}
    </FocusedScreen>
  );
}
