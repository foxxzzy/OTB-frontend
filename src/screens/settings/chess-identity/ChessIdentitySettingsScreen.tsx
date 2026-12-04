import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { describeIdChecks, prepareChessIds, type ChessIdErrors } from '@/features/profile/chessIds';
import { ChessIdFields, type ChessIdValues } from '@/features/profile/components/ChessIdFields';
import type { Profile } from '@/features/profile/profileTypes';
import { useProfile } from '@/features/profile/useProfile';
import { layout } from '@/styles';
import { useEcf } from '@/features/ecf/useEcf';

import { RequireProfile } from '../components/RequireProfile';
import { SettingsPage } from '../components/SettingsPage';

const NO_ERRORS: ChessIdErrors = { ecfCode: null, fideId: null };

// The ECF code and FIDE ID the user gave (profiles.ecf_code / fide_id), as in
// set-up. ECF connections and Standard ratings are maintained by the BFF.
export function ChessIdentitySettingsScreen() {
  return (
    <SettingsPage title="Chess identity" intro="The IDs we use to find your published ratings.">
      <RequireProfile>{(profile) => <ChessIdentitySettings profile={profile} />}</RequireProfile>
    </SettingsPage>
  );
}

function ChessIdentitySettings({ profile }: { profile: Profile }) {
  const { updateSettings } = useProfile();
  const { state: ecfState } = useEcf();
  const showToast = useToast();
  const linkedCode = ecfState.status === 'ready' ? ecfState.summary.identity.ecfCode : null;
  const [values, setValues] = useState<ChessIdValues>({ ecfCode: linkedCode ?? profile.ecfCode ?? '', fideId: profile.fideId ?? '' });
  const [errors, setErrors] = useState<ChessIdErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const hasChanges = values.ecfCode.trim().toUpperCase() !== (linkedCode ?? profile.ecfCode ?? '') || values.fideId.trim() !== (profile.fideId ?? '');
  const needsConnection = values.ecfCode.trim() !== '' && (!profile.playerId || ecfState.status === 'unlinked'
    || saveError !== null || (ecfState.status === 'ready' && ecfState.summary.syncStatus === 'failed'));

  useEffect(() => {
    if (linkedCode) setValues(current => current.ecfCode === (profile.ecfCode ?? '')
      ? { ...current, ecfCode: linkedCode } : current);
  }, [linkedCode, profile.ecfCode]);

  const save = async () => {
    if (isSaving) return;
    setSaveError(null);
    if(!values.ecfCode.trim())return setErrors({ecfCode:'An ECF rating code is required.',fideId:null});
    setIsSaving(true);
    const prepared = await prepareChessIds(values, needsConnection ? { ecfCode: null, fideId: profile.fideId } : profile);
    if (!prepared.ok) {
      setIsSaving(false);
      return setErrors(prepared.errors);
    }
    const result = await updateSettings({ ecfCode: prepared.ecfCode, fideId: prepared.fideId });
    setIsSaving(false);
    if (!result.ok) return setSaveError(result.message);
    setValues({ ecfCode: result.profile.ecfCode ?? '', fideId: result.profile.fideId ?? '' });
    showToast(prepared.ecfCode ? 'ECF connected. Your rating and form will refresh in the background.' : describeIdChecks(prepared.checks) ?? 'Saved');
  };

  return (
    <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 22 }}>
        <ChessIdFields
          values={values}
          onChange={(changes) => {
            setValues((current) => ({ ...current, ...changes }));
            setErrors(NO_ERRORS);
            setSaveError(null);
          }}
        errors={errors}
        editable={!isSaving}
      />
      {saveError && <Text variant="detail" tone="loss" accessibilityRole="alert" style={{ marginTop: 12 }}>{saveError}</Text>}
      {ecfState.status === 'ready' && <Text variant="detail" tone="secondary" style={{ marginTop: 12 }}>
        Connected to {ecfState.summary.identity.name} · {ecfState.summary.identity.ecfCode}
      </Text>}
      {ecfState.status === 'ready' && ecfState.summary.syncStatus !== 'complete' && <Text variant="detail" tone="muted" style={{ marginTop: 12 }}>
        {ecfState.summary.syncStatus === 'failed'
          ? 'ECF refresh failed. Cached data is retained. Connect again to retry.'
          : 'Your ECF rating and form are updating. You can leave this screen.'}
      </Text>}
      {isSaving && values.ecfCode.trim() !== '' && <Text variant="detail" tone="muted" style={{ marginTop: 12 }}>
        Checking your ECF identity. Your current rating and form are cached in the background.
      </Text>}
      <Button
        label={isSaving ? (values.ecfCode.trim() ? 'Connecting ECF…' : 'Saving…') : needsConnection ? 'Connect ECF' : 'Save changes'}
        onPress={save}
        disabled={(!hasChanges && !needsConnection) || isSaving}
        style={{ marginTop: 26 }}
      />
    </View>
  );
}
