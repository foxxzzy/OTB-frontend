import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {LegalLinks} from '@/features/legal/LegalLinks';
import { useAuth } from '@/features/auth/useAuth';

import { CredentialsFields } from './components/CredentialsFields';
import { useCredentialsForm } from './useCredentialsForm';

// Creates the Supabase account. When the project returns a session (email
// confirmation off, as in development) the user is signed in and the root
// navigator moves on by itself. If confirmation is on, sign-up returns no
// session, so we explain what to do next instead.
export function CreateAccountScreen() {
  const navigation = useNavigation();
  const { signUp } = useAuth();
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const form = useCredentialsForm(async (credentials) => {
    const result = await signUp(credentials);
    if (!result.ok) return result.message;
    if (result.needsEmailConfirmation) setConfirmationEmail(credentials.email);
    return null;
  });

  if (confirmationEmail) {
    return (
      <FocusedScreen
        header={<ScreenHeader backVariant="plain" />}
        actions={<Button label="Go to sign in" onPress={() => navigation.navigate('SignIn')} />}
      >
        <Text variant="screenTitle" accessibilityRole="header">
          Check your email
        </Text>
        <Text variant="body" tone="secondary" style={{ marginTop: 8, maxWidth: 320 }}>
          We sent a confirmation link to {confirmationEmail}. Open it on this device to confirm your address.
        </Text>
      </FocusedScreen>
    );
  }

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backVariant="plain" />}
      actions={
        <>
          <Button
            label={form.isSubmitting ? 'Creating account…' : 'Create account'}
            onPress={form.submit}
            disabled={form.isSubmitting}
          />
          <Button
            variant="ghost"
            label="I already have an account"
            onPress={() => navigation.navigate('SignIn')}
            disabled={form.isSubmitting}
          />
        </>
      }
    >
      <Text variant="screenTitle" accessibilityRole="header">
        Create your account
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        An email and a password is all you need to start. Your chess details come next.
      </Text>
      <LegalLinks/>
      <CredentialsFields
        validation={form.validation}
        email={form.email}
        onChangeEmail={form.setEmail}
        password={form.password}
        onChangePassword={form.setPassword}
        passwordPurpose="new"
        error={form.error}
        editable={!form.isSubmitting}
        onSubmit={form.submit}
      />
    </FocusedScreen>
  );
}
