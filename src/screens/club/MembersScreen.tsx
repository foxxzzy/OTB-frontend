import {AccountReportAction} from '@/features/moderation/AccountReportAction';
import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ScrollView, View } from 'react-native';
import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { LoadingState } from '@/components/ui/LoadingState';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { getClubMembers, getClubMemberManagement, manageMember } from '@/features/club/clubRepository';
import type { ClubStatus } from '@/features/club/clubApiTypes';
import { useRequestAffiliations } from '@/features/club/useRequestAffiliations';
import { useLoadedProfile } from '@/features/profile/useProfile';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { layout, useTheme } from '@/styles';
import { canManageClub } from '@/features/club/workspaceState';
import { ClubPlayerListHeader, ClubPlayerRow } from '@/features/club/components/ClubPlayerRow';
import { ClubAffiliationBadge } from './components/ClubAffiliationBadge';

export function MembersScreen({ route, header, management=false }: Pick<RootScreenProps<'Members'>,'route'> & {header?:ReactNode;management?:boolean}) {
  const navigation = useNavigation();
  const userId = useLoadedProfile()?.id;
  const { colors } = useTheme();
  const toast = useToast();
  const [panel, setPanel] = useState<'members' | 'requests'>(route.params.panel === 'requests' ? 'requests' : 'members');
  useEffect(() => { setPanel(route.params.panel === 'requests' ? 'requests' : 'members'); }, [route.params.panel]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<'remove' | 'transfer' | null>(null);
  const [busy, setBusy] = useState(false);
  const [localStatuses, setLocalStatuses] = useState<Record<string, ClubStatus>>({});
  const pending = useRef(false);
  useEffect(()=>{setSelectedId(null);setConfirmation(null);setLocalStatuses({});},[route.params.clubId,management]);
  const load = useCallback((signal?:AbortSignal) => (management?getClubMemberManagement:getClubMembers)(route.params.clubId,signal), [route.params.clubId,management]);
  const { state, reload, reloadAfterMutation } = useFocusedData(load, 'Couldn’t load members.',30_000);
  // Never retain a previously authorised roster after a failed revalidation.
  const data = state.status === 'ready' && !state.refreshing && !state.refreshError ? state.data : null;
  const managing = management && !!data && canManageClub(data.club);
  const activePanel = managing ? panel : 'members';
  const members = data?.members.map(member => ({ ...member, status: localStatuses[member.id] ?? member.status })) ?? [];
  const approved = members.filter(member => member.status === 'approved');
  const requests = members.filter(member => member.status === 'pending');
  const selected = approved.find(member => member.id === selectedId);
  const affiliationChecks = useRequestAffiliations(route.params.clubId, data?.club.ecf_code ?? null, data?.members, managing && activePanel === 'requests');
  const run = async (action: Parameters<typeof manageMember>[1], memberId: string) => {
    if (pending.current) return;
    pending.current = true; setBusy(true);
    try {
      await manageMember(route.params.clubId, action, memberId);
      if (action === 'remove' || action === 'reject' || action === 'approve') {
        const status = action === 'remove' ? 'removed' : action === 'reject' ? 'rejected' : 'approved';
        setLocalStatuses(current => ({ ...current, [memberId]: status }));
      }
      setSelectedId(null); setConfirmation(null);
      await reloadAfterMutation(); setLocalStatuses({});
      toast(action === 'remove' ? 'Member removed' : action === 'reject' ? 'Request declined' : action === 'approve' ? 'Member approved' : 'Membership updated');
    } catch (error) { toast(getErrorMessage(error, 'Couldn’t update membership.')); await reload(); }
    finally { pending.current = false; setBusy(false); }
  };
  const canManageSelected = !!selected && selected.id !== userId && selected.role !== 'owner';
  const owner = data?.club.role === 'owner';

  return <Screen header={header ?? <ScreenHeader backLabel="Club" />} onRefresh={() => { void reload(); }}>
    <View style={{ padding: layout.screenGutter, gap: 16 }}>
      <Text variant="pageTitle">{managing ? 'Members & requests' : 'Members'}</Text>
      {managing && <Button label="ECF membership renewals" variant="secondary" onPress={()=>navigation.navigate('ClubMemberships',{clubId:route.params.clubId,window:'three-months'})} />}
      {managing && <SegmentedControl fill value={activePanel} onChange={setPanel}
        options={[{ value: 'members', label: `Members (${approved.length})` }, { value: 'requests', label: `Requests (${requests.length})` }]} />}
    </View>
    {(state.status === 'loading' || state.status==='ready' && state.refreshing) && <LoadingState variant="members" />}
    {(state.status === 'error' || state.status==='ready' && state.refreshError) && <ErrorState title="Couldn’t load members" state={state} onRetry={reload}/>}
    {data && <>
      <View style={{ paddingHorizontal: layout.screenGutter }}>
        <ClubPlayerListHeader />
        <Text variant="caption" tone="muted">ECF ratings · — means unavailable.</Text>
      </View>
      {(activePanel === 'members' ? approved : requests).map(member => {
        const check = affiliationChecks.forMember(member);
        return <View key={member.id} style={{ paddingHorizontal: layout.screenGutter, paddingVertical: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.hairlineFaint }}>
          <View style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><ClubPlayerRow name={`${member.name}${member.id === userId ? ' · you' : ''}`} ratings={member.ratings} /></View>{member.id!==userId&&<AccountReportAction accountId={member.id} clubId={route.params.clubId}/>}</View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Text variant="caption" tone="muted" style={{ flex: 1 }}>{member.ecfCode ? `ECF ${member.ecfCode}` : 'ECF identity not linked'}{activePanel === 'members' ? ` · ${member.role === 'owner' ? 'Owner' : member.role === 'admin' ? 'Admin' : 'Member'}` : ''}</Text>
            {managing && activePanel === 'members' && <IconButton accessibilityLabel={`Manage ${member.name}`} onPress={() => { if (!busy) { setSelectedId(member.id); setConfirmation(null); } }}>
              <Text variant="rowTitle" tone="secondary" style={{ fontSize: 24 }}>···</Text>
            </IconButton>}
          </View>
          {activePanel === 'requests' && <>
            <ClubAffiliationBadge affiliation={check.affiliation} failed={!!check.error} clubCode={data.club.ecf_code} />
            {!!check.affiliation?.clubs.length && <Text variant="caption" tone="muted">ECF clubs: {check.affiliation.clubs.map(club => `${club.name} (${club.code})`).join(', ')}</Text>}
            {check.checking && <LoadingState inset={false} variant="text" label="Checking ECF clubs"/>}
            {check.error && !check.checking && <><Text variant="caption" tone="warning">{check.error}</Text>
              <Button label="Retry ECF check" variant="link" size="small" onPress={() => { void affiliationChecks.retry(member.id); }} /></>}
            {!member.ecfCode && <Text variant="caption" tone="warning">They must link an ECF identity before this request can be approved.</Text>}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Approve" disabled={busy || !member.ecfCode} style={{ flex: 1 }} onPress={() => run('approve', member.id)} />
              <Button label="Decline" variant="secondary" disabled={busy} style={{ flex: 1 }} onPress={() => run('reject', member.id)} />
            </View>
          </>}
        </View>;
      })}
      {activePanel === 'members' && !approved.length && <EmptyState title="No members yet" message="Approved members will appear here." />}
      {activePanel === 'requests' && !requests.length && <EmptyState title="No pending requests" message="New join requests will appear here." />}
      {managing && owner && activePanel === 'members' && <Text variant="caption" tone="muted" style={{ padding: layout.screenGutter }}>Use a member’s ··· menu to change their role or transfer ownership.</Text>}
    </>}
    {selected && managing && <BottomSheet visible title={confirmation === 'remove' ? 'Remove this member?' : confirmation === 'transfer' ? 'Transfer ownership?' : selected.name}
      onClose={() => { if (!pending.current) { setSelectedId(null); setConfirmation(null); } }}>
      {confirmation ? <View style={{ paddingTop: 12, gap: 16 }}>
        <Text variant="body">{confirmation === 'remove'
          ? `Remove ${selected.name} from this club? Their original games are kept and withdrawn from this club. They can submit a new join request.`
          : `Make ${selected.name} the club owner? You’ll remain an admin and lose owner-only controls.`}</Text>
        <Button label={busy ? 'Updating…' : confirmation === 'remove' ? 'Remove member' : 'Transfer ownership'} variant="destructive" disabled={busy}
          onPress={() => run(confirmation, selected.id)} />
        <Button label="Cancel" variant="ghost" disabled={busy} onPress={() => setConfirmation(null)} />
      </View> : <ScrollView style={{ flexShrink: 1 }}>
        <Text variant="caption" tone="muted" style={{ padding: 16 }}>{selected.ecfCode ? `ECF ${selected.ecfCode}` : 'ECF identity not linked'}</Text>
        {canManageSelected && owner && <>
          <NavigationRow label={selected.role === 'admin' ? 'Make member' : 'Make admin'} onPress={() => run(selected.role === 'admin' ? 'demote' : 'promote', selected.id)} />
          <NavigationRow label="Transfer ownership" onPress={() => { if (!busy) setConfirmation('transfer'); }} />
        </>}
        {canManageSelected && (owner || selected.role === 'member') && <NavigationRow label="Remove member" tone="destructive" onPress={() => { if (!busy) setConfirmation('remove'); }} />}
        {(!canManageSelected || (!owner && selected.role === 'admin')) && <Text variant="body" tone="muted" style={{ padding: 16 }}>
          {selected.id === userId ? (owner ? 'This is you. Choose another member to transfer ownership before leaving.' : 'This is you. Use Club options to leave.')
            : selected.role === 'owner' ? 'The current owner must transfer ownership themselves.' : 'Only the owner can manage other admins.'}
        </Text>}
        {busy && <Text variant="caption" tone="muted">Updating membership…</Text>}
      </ScrollView>}
    </BottomSheet>}
  </Screen>;
}
