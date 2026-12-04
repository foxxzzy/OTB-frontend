import { useNavigation } from '@react-navigation/native';

import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useAuth } from '@/features/auth/useAuth';

import { CredentialsFields } from './components/CredentialsFields';
import { useCredentialsForm } from './useCredentialsForm';

// A successful sign-in does not navigate: the new session changes the auth
// state, and the root navigator swaps to the signed-in screens.
export function SignInScreen() {
  const navigation = useNavigation();
  const { signIn } = useAuth();
  const form = useCredentialsForm(async (credentials) => {
    const result = await signIn(credentials);
    return result.ok ? null : result.message;
  });

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backVariant="plain" />}
      actions={
        <>
          <Button testID="auth-sign-in" label={form.isSubmitting ? 'Signing in…' : 'Sign in'} onPress={form.submit} disabled={form.isSubmitting} />
          <Button
            variant="ghost"
            label="Forgot your password?"
            onPress={() => navigation.navigate('ForgotPassword')}
            disabled={form.isSubmitting}
          />
          <Button
            variant="ghost"
            label="Create an account instead"
            onPress={() => navigation.navigate('CreateAccount')}
            disabled={form.isSubmitting}
          />
        </>
      }
    >
      <Text variant="screenTitle" accessibilityRole="header">
        Welcome back
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        Sign in with the email and password you used to create your account.
      </Text>
      <CredentialsFields
        validation={form.validation}
        email={form.email}
        onChangeEmail={form.setEmail}
        password={form.password}
        onChangePassword={form.setPassword}
        passwordPurpose="current"
        error={form.error}
        editable={!form.isSubmitting}
        onSubmit={form.submit}
      />
    </FocusedScreen>
  );
}
