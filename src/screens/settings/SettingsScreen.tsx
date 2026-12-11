import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { View } from 'react-native';

import type { RootStackParamList } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useAuth } from '@/features/auth/useAuth';
import type { Profile } from '@/features/profile/profileTypes';
import { useLoadedProfile, useProfile } from '@/features/profile/useProfile';
import { layout, useAppearance } from '@/styles';

import { APPEARANCE_LABELS } from './appearance/appearanceOptions';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { ModeSwitcher } from '@/features/club/components/ModeSwitcher';
import { SettingsGroup } from './components/SettingsGroup';

type SettingsRoute = Extract<
  keyof RootStackParamList,
  'AccountSettings' | 'ChessIdentitySettings' | 'AppearanceSettings' | 'NotificationSettings' | 'PrivacySettings' | 'ExportData' | 'Help' | 'BlockedAccounts' | 'OperatorReports'
>;

export function SettingsScreen() {
  const navigation = useNavigation();
  const { mode } = useWorkspace();
  const { appearance } = useAppearance();
  const { state: authState, signOut } = useAuth();
  const profile = useLoadedProfile();
  const { ecfState } = useProfile();
  const email = authState.status === 'signedIn' ? (authState.user.email ?? '') : '';

  const rows: { route: SettingsRoute; label: string; value: string }[] = [
    { route: 'AccountSettings', label: 'Account', value: email },
    { route: 'ChessIdentitySettings', label: 'Chess identity', value: ecfState.status === 'ready'
      ? `ECF ${ecfState.summary.identity.ecfCode}` : profile ? describeChessIds(profile) : '' },
    { route: 'AppearanceSettings', label: 'Appearance', value: APPEARANCE_LABELS[appearance] },
    { route: 'NotificationSettings', label: 'Notifications', value: profile ? (profile.notificationsEnabled ? 'On' : 'Off') : '' },
    { route: 'PrivacySettings', label: 'Privacy', value: 'Per-game sharing' },
    { route: 'ExportData', label: 'Export data', value: 'PGN, CSV' },
    { route: 'BlockedAccounts', label: 'Blocked accounts', value: '' },
    ...(profile?.safety?.moderator?[{route:'OperatorReports' as const,label:'OTB safety review',value:''}]:[]),
    { route: 'Help', label: 'About & Support', value: '' },
  ];

  const showToast = useToast();
  const [isSigningOut, setIsSigningOut] = useState(false);

  // On success the auth state changes and the root navigator shows the
  // signed-out screens; there is nothing to navigate here.
  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    const result = await signOut();
    if (!result.ok) {
      setIsSigningOut(false);
      showToast(result.message);
    }
  };

  return (
    <Screen header={<ScreenHeader />}>
      <Text variant="pageTitle" accessibilityRole="header" style={{ marginHorizontal: layout.screenGutter, marginTop: 8, marginBottom: 14 }}>
        Settings
      </Text>
      {rows.filter(row => mode === 'user' || !['ChessIdentitySettings', 'PrivacySettings', 'ExportData'].includes(row.route)).map((row) => (
        <NavigationRow key={row.route} label={row.label} value={row.value} onPress={() => navigation.navigate(row.route)} />
      ))}
      <SettingsGroup title="App mode" note="Club management is for people who organise or help run a club. You can join clubs and see their activity in Personal.">
        <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 8 }}><ModeSwitcher /></View>
      </SettingsGroup>
      <View style={{ marginTop: 26 }}>
        <NavigationRow
          label={isSigningOut ? 'Signing out…' : 'Sign out'}
          tone="destructive"
          showChevron={false}
          onPress={handleSignOut}
          bordered
        />
      </View>
    </Screen>
  );
}

function describeChessIds(profile: Profile): string {
  if (profile.ecfCode) return `ECF ${profile.ecfCode}`;
  if (profile.fideId) return `FIDE ${profile.fideId}`;
  return 'Not added';
}
