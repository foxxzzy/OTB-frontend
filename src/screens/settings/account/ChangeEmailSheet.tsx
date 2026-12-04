import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { useAuth } from '@/features/auth/useAuth';

interface ChangeEmailSheetProps {
  visible: boolean;
  currentEmail: string;
  onClose: () => void;
}

// The change only takes effect once confirmed from the link Supabase emails
// (to the new address, and also the current one if "secure email change" is
// on for the project). Until then the old address keeps working.
export function ChangeEmailSheet({ visible, currentEmail, onClose }: ChangeEmailSheetProps) {
  const { changeEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setEmail('');
    setError(null);
    setSentTo(null);
  }, [visible]);

  const send = async () => {
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) return setError('Enter a valid email address.');
    if (trimmed.toLowerCase() === currentEmail.toLowerCase()) return setError('That’s already your email address.');
    setIsSending(true);
    setError(null);
    const result = await changeEmail(trimmed);
    setIsSending(false);
    if (result.ok) setSentTo(trimmed);
    else setError(result.message);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={sentTo ? 'Confirm your new email' : 'Change email'}>
      {sentTo ? (
        <View style={{ marginTop: 6, gap: 14 }}>
          <Text variant="body" tone="secondary">
            We’ve sent a confirmation link to {sentTo}. You may also get one at {currentEmail}. Your email changes once
            the link is opened; until then, keep signing in with {currentEmail}.
          </Text>
          <Button label="Done" onPress={onClose} />
        </View>
      ) : (
        <View style={{ marginTop: 10, gap: 10 }}>
          <TextField
            label="New email"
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
            <Text variant="detail" tone="loss" accessibilityRole="alert">
              {error}
            </Text>
          )}
          <Button label={isSending ? 'Sending…' : 'Send confirmation link'} onPress={send} disabled={isSending} />
        </View>
      )}
    </BottomSheet>
  );
}
