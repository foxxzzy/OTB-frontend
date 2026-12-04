import {DownloadAccountDataSheet} from './DownloadAccountDataSheet';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useAuth } from '@/features/auth/useAuth';
import { IdentityFields, identityFieldErrors, type IdentityValues } from '@/features/profile/components/IdentityFields';
import {useFormValidation} from '@/hooks/useFormValidation';
import type { Profile } from '@/features/profile/profileTypes';
import { useProfile } from '@/features/profile/useProfile';
import { prepareIdentity, splitDisplayName } from '@/features/profile/usernames';
import { useUsernameStatus } from '@/features/profile/useUsernameStatus';
import {BirthCorrectionSheet} from '@/features/profile/BirthCorrectionSheet';
import { layout } from '@/styles';
import { formatLongDate } from '@/utils/formatDate';

import { RequireProfile } from '../components/RequireProfile';
import { SettingsGroup } from '../components/SettingsGroup';
import { SettingsPage } from '../components/SettingsPage';
import { ChangeEmailSheet } from './ChangeEmailSheet';
import { DeleteAccountSheet } from './DeleteAccountSheet';

export function AccountSettingsScreen() {
  const [isDownloadSheetOpen,setIsDownloadSheetOpen]=useState(false);
  const [isDeleteSheetOpen,setIsDeleteSheetOpen]=useState(false);
  return (
    <SettingsPage title="Account" intro="How you appear in OTB, and the details you sign in with.">
      <RequireProfile>{(profile) => <AccountDetails profile={profile} />}</RequireProfile>
      <SettingsGroup title="Your account data" note="Download a private copy of your data, or permanently remove your account.">
        <NavigationRow label="Download all my data" detail="Complete account records and uploads" bordered onPress={()=>setIsDownloadSheetOpen(true)}/>
        <NavigationRow label="Delete account" tone="destructive" showChevron={false} bordered onPress={()=>setIsDeleteSheetOpen(true)}/>
      </SettingsGroup>
      {isDownloadSheetOpen&&<DownloadAccountDataSheet onClose={()=>setIsDownloadSheetOpen(false)}/>}
      <DeleteAccountSheet visible={isDeleteSheetOpen} onClose={()=>setIsDeleteSheetOpen(false)}/>
    </SettingsPage>
  );
}

function AccountDetails({ profile }: { profile: Profile }) {
  const { state: authState } = useAuth();
  const { updateSettings } = useProfile();
  const showToast = useToast();
  const [identity, setIdentity] = useState<IdentityValues>({ username: profile.username, ...splitDisplayName(profile.displayName) });
  const usernameStatus = useUsernameStatus(identity.username, profile.username);
  const [isSaving, setIsSaving] = useState(false);
  const [isEmailSheetOpen, setIsEmailSheetOpen] = useState(false);
  const [isBirthCorrectionOpen, setIsBirthCorrectionOpen] = useState(false);

  const user = authState.status === 'signedIn' ? authState.user : null;
  const prepared = prepareIdentity(identity);
  const hasChanges = !prepared.ok || prepared.username !== profile.username || prepared.displayName !== profile.displayName;
  const validation=useFormValidation(identityFieldErrors(identity));

  const save = async () => {
    if(!validation.validate())return;
    if (!prepared.ok) return showToast(prepared.message);
    if (usernameStatus.state === 'taken') return showToast('That username is taken. Try another.');
    setIsSaving(true);
    const result = await updateSettings({ username: prepared.username, displayName: prepared.displayName });
    setIsSaving(false);
    showToast(result.ok ? 'Saved' : result.message);
  };

  return (
    <>
      <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 22 }}>
        <IdentityFields
          validation={validation}
          values={identity}
          onChange={(changes) => setIdentity((current) => ({ ...current, ...changes }))}
          usernameStatus={usernameStatus}
          editable={!isSaving}
        />
      </View>

      <SettingsGroup title="Sign-in">
        <View style={{ paddingHorizontal: layout.screenGutter }}>
          <KeyValueRow label="Email" value={user?.email ?? '—'} />
          {user?.new_email && <KeyValueRow label="Waiting to confirm" value={user.new_email} />}
          <KeyValueRow label="Sign-in method" value="Email and password" />
          <KeyValueRow label="Plan" value="Free while in beta" />
          <KeyValueRow label="Member since" value={user ? formatLongDate(user.created_at.slice(0, 10)) : '—'} isLast />
        </View>
      </SettingsGroup>

      <SettingsGroup note={user?.new_email ? 'Open the link we emailed to finish changing your address.' : undefined}>
        <NavigationRow label="Change email" bordered onPress={() => setIsEmailSheetOpen(true)} />
        <NavigationRow label="Change date of birth" detail="Request a correction for review" onPress={() => setIsBirthCorrectionOpen(true)} />
      </SettingsGroup>


      <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 26 }}>
        <Button label={isSaving ? 'Saving…' : 'Save changes'} onPress={save} disabled={!hasChanges || isSaving} />
      </View>

      <ChangeEmailSheet visible={isEmailSheetOpen} currentEmail={user?.email ?? ''} onClose={() => setIsEmailSheetOpen(false)} />
      {isBirthCorrectionOpen && <BirthCorrectionSheet onClose={() => setIsBirthCorrectionOpen(false)}/>}
    </>
  );
}
