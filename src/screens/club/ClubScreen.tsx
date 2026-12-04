import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Chevron } from '@/components/ui/Chevron';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SettingsIcon } from '@/components/ui/icons';
import { LoadingState } from '@/components/ui/LoadingState';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { Text } from '@/components/ui/Text';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { deleteClub, getClub, getClubForManagement, listClubs, manageMember } from '@/features/club/clubRepository';
import { clubDateInput, isUpcomingClubEvent } from '@/features/club/clubEventDates';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { layout, useTheme } from '@/styles';
import { useWorkspace } from '@/features/club/WorkspaceProvider';
import { canManageClub } from '@/features/club/workspaceState';
import { ClubCreation, ClubDirectory, ClubEdit, ClubExitConfirmation, ClubPicker } from './components/ClubDialogs';
import { useLoadedProfile } from '@/features/profile/useProfile';
import { ClubManagementBubbles } from './components/ClubManagementBubbles';
import { ClubCommunity } from './components/ClubCommunity';
import { getEcfMembershipState, ukCalendarDate } from '@/features/ecf/membership';
import { listFixtures } from '@/features/club/fixtureRepository';

type Panel = 'picker' | 'directory' | 'create' | 'edit' | 'options' | 'leave' | 'delete' | null;

export function ClubWorkspaceScreen() {
  return <ClubScreen workspace />;
}

export function ClubManagementToolsScreen({route}:{route?:{params?:{create?:boolean}}}) {
  return <ClubScreen workspace toolsOnly route={route} header={<ScreenHeader backLabel="Club management"/>}/>;
}

export function ClubScreen({ route, workspace = false, toolsOnly = false, header, onClubsChanged }: { route?: { params?: { clubId?: string; create?:boolean } }; workspace?: boolean; toolsOnly?:boolean; header?:ReactNode; onClubsChanged?:()=>Promise<void> }) {
  const navigation = useNavigation();
  const toast = useToast();
  const profile = useLoadedProfile();
  const hasLinkedEcf = !!profile?.playerId && !!profile.ecfCode;
  const { colors } = useTheme();
  const { mode, clubId: workspaceClubId, selectClub } = useWorkspace();
  const management = workspace && mode === 'club';
  const [selected, setSelected] = useState<string | null>(route?.params?.clubId ?? null);
  const [panel, setPanel] = useState<Panel>(toolsOnly && route?.params?.create ? 'create' : null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => { if (route?.params?.clubId) setSelected(route.params.clubId); }, [route?.params?.clubId]);
  const load = useCallback(async (signal?:AbortSignal) => {
    const clubs = await listClubs(signal);
    const captainClubs = management ? (await Promise.all(clubs.filter(c => c.status === 'approved' && !canManageClub(c)).map(async c =>
      (await listFixtures(c.id,signal)).teams.some(t => t.canManage) ? c.id : null))).filter((id): id is string => id !== null) : [];
    const available = management ? clubs.filter(c => canManageClub(c) || captainClubs.includes(c.id)) : clubs;
    const requested = management ? workspaceClubId : selected;
    const id = available.find(club => club.id === requested)?.id ?? available.find(club => club.status === 'approved')?.id;
    const administrator=management && canManageClub(available.find(club=>club.id===id) ?? {role:null,status:null});
    return { clubs, captainClubs, overview: id ? await (administrator?getClubForManagement:getClub)(id,signal) : null };
  }, [selected, management, workspaceClubId]);
  const { state, reload } = useFocusedData(load, 'Couldn’t load clubs.');
  const run = async (work: () => Promise<unknown>) => {
    if (pending.current) return;
    pending.current = true; setBusy(true);
    try { await work(); await reload(); } catch (error) { toast(getErrorMessage(error, 'Couldn’t update the club.')); }
    finally { pending.current = false; setBusy(false); }
  };
  const overview = state.status === 'ready' && (!management || !state.refreshing && !state.refreshError) ? state.data.overview : null;
  const club = overview?.club;
  const clubs = state.status === 'ready' ? state.data.clubs : [];
  const captainClubs = state.status === 'ready' ? state.data.captainClubs ?? [] : [];
  const choices = clubs.filter(candidate => management ? canManageClub(candidate) || captainClubs.includes(candidate.id) : candidate.status === 'approved');
  const managing = management && !!club && canManageClub(club);
  const upcoming = overview?.events.find(event => isUpcomingClubEvent(event));
  const choose = (id: string) => { if (management) selectClub(id); else setSelected(id); setPanel(null); };
  const pendingCount = overview?.members.filter(member => member.status === 'pending').length ?? 0;
  const today = ukCalendarDate();
  const expiringCount = overview?.members.filter(member => member.status === 'approved'
    && ['urgent', 'expired'].includes(getEcfMembershipState(member.membership?.dueDate, today))).length ?? 0;
  return <Screen header={header} bottomSpacing={toolsOnly?32:96} onRefresh={() => { void reload(); }}>
    {!toolsOnly && <View style={{ paddingHorizontal: layout.screenGutter, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text variant="screenTitle">{management ? 'Club management' : 'Clubs'}</Text>
          <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>{management ? 'For people who help run a club' : 'Your chess community'}</Text>
        </View>
        {management && <IconButton accessibilityLabel="Settings" onPress={() => navigation.navigate('Settings')}><SettingsIcon color={colors.inkSecondary} /></IconButton>}
        <IconButton accessibilityLabel="Club options" onPress={() => setPanel('options')}>
          <Text variant="rowTitle" tone="secondary" style={{ fontSize: 24 }}>···</Text>
        </IconButton>
      </View>
      {state.status==='loading' && <LoadingState variant="clubSelector" inset={false}/> }
      {state.status === 'ready' && (management || !!club) && <Pressable accessibilityRole="button" accessibilityLabel={club ? `Switch club, ${club.name}` : 'Choose a club'}
        accessibilityState={{ expanded: panel === 'picker' }} onPress={() => setPanel('picker')}
        style={({ pressed }) => ({ borderWidth: 1, borderColor: colors.hairline, backgroundColor: pressed ? colors.chip : colors.surface,
          borderRadius: 12, minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 })}>
        {!management && club && <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' }}><Text variant="rowTitle" tone="copper">{club.name.trim().slice(0, 1).toUpperCase()}</Text></View>}
        <View style={{flex:1,minWidth:0,gap:5}}>
          <Text variant="rowTitle">{club?.name ?? (management ? 'Select a club' : 'Find your club')}</Text>
          {!management && club?.ecf_code && <Text variant="caption" tone="muted">ECF club code · {club.ecf_code}</Text>}
        </View>
        {club && <Text variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{club.status === 'pending' ? 'Pending' : managing ? (club.role === 'owner' ? 'Owner' : 'Admin') : `${club.memberCount} members`}</Text>}
        <View style={{ transform: [{ rotate: '90deg' }] }}><Chevron /></View>
      </Pressable>}
    </View>}
    {toolsOnly && <View style={{paddingHorizontal:layout.screenGutter,gap:14,paddingTop:8}}>
      <Text variant="pageTitle">More options</Text>
      <Text tone="secondary">Club tools and settings</Text>
      {club && <>
        {managing && <Button label="Edit club details" variant="secondary" onPress={()=>setPanel('edit')}/>}
        <Button label={managing?'Shared games & moderation':'Shared club games'} variant="secondary" onPress={()=>navigation.navigate('ClubGames',{clubId:club.id})}/>
        {managing && <Button label="Content reports" variant="secondary" onPress={()=>navigation.navigate('ClubReports',{clubId:club.id})}/>}
        <Button label="Club options" variant="secondary" onPress={()=>setPanel('options')}/>
      </>}
      <Button label="App settings" variant="secondary" onPress={()=>navigation.navigate('Settings')}/>
    </View>}

    {state.status === 'loading' && <LoadingState variant={management?'dashboard':toolsOnly?'detail':'clubHome'} style={{marginTop:38}}/>}
    {state.status === 'error' && <ErrorState title="Couldn’t load clubs" state={state} onRetry={reload}/>}
    {state.status === 'ready' && !club && <View style={{ padding: layout.screenGutter, gap: 14, marginTop: 12 }}>
      <Text variant="pageTitle">{management ? 'You don’t need to create a club' : 'Find your people'}</Text>
      <Text variant="body" tone="secondary">{management
        ? 'Just here to play? Join your club in Personal. Club management is only for organisers and admins. If your club is already on OTB, ask its owner to add you as an admin.'
        : 'Join an existing club to see its events and shared games. You don’t need to set one up yourself.'}</Text>
      <Button label={management ? 'Settings' : 'Find a club'} onPress={() => management ? navigation.navigate('Settings') : setPanel('directory')} />
      {management && <Button label="I help run a club" variant="link" onPress={() => setPanel('create')} />}
    </View>}

    {!toolsOnly && club && overview && <>
      <View style={{ paddingHorizontal: layout.screenGutter, marginTop: 18, gap: 12 }}>
        {club.description ? <Text variant="body" tone="secondary" numberOfLines={3}>{club.description}</Text> : null}
        {management && club.ecf_code && <Text variant="caption" tone="muted">ECF club code · {club.ecf_code}</Text>}
        {club.status !== 'approved' && <>
          {hasLinkedEcf || club.status === 'pending' ? <Button label={club.status === 'pending' ? 'Request sent' : 'Request to join'}
            disabled={busy || club.status === 'pending'} onPress={() => run(() => manageMember(club.id, 'request'))} />
            : <><Text variant="body" tone="muted">Link your ECF identity before requesting to join a club.</Text>
              <Button label="Link ECF identity" onPress={() => navigation.navigate('ChessIdentitySettings')} /></>}
          {club.status === 'pending' && <Button label="Cancel join request" variant="link" disabled={busy} onPress={() => run(() => manageMember(club.id, 'leave'))} />}
        </>}
        {managing && pendingCount > 0 && <NavigationRow label={`${pendingCount} join request${pendingCount === 1 ? '' : 's'} waiting`}
          onPress={() => navigation.navigate('Members', { clubId: club.id, panel: 'requests' })} />}
        {managing && <NavigationRow label="Content reports" onPress={() => navigation.navigate('ClubReports',{clubId:club.id})} />}
      </View>
      {club.status === 'approved' && <>
        {managing && <View style={{paddingHorizontal:20}}><Button label="Club game records" variant="link" onPress={()=>navigation.navigate('ClubRecords',{clubId:club.id})}/></View>}
        {managing && <ClubManagementBubbles clubId={club.id} memberCount={club.memberCount} expiringCount={expiringCount} />}
        {management && <View style={{paddingHorizontal:layout.screenGutter,marginTop:18}}><Button label="Fixtures & team selection" variant="secondary" onPress={()=>navigation.navigate('ClubFixtures',{clubId:club.id})} /></View>}
        {managing && <View style={{ marginTop: 26 }}>
          <SectionHeader title="Events" inset action={{ label: 'All events', onPress: () => navigation.navigate('ClubEvents', { clubId: club.id }) }} />
          {upcoming ? <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Tournament', { tournamentId: upcoming.id })}
            style={({ pressed }) => ({ marginHorizontal: layout.screenGutter, marginTop: 12, padding: 16, borderRadius: 14,
              borderWidth: 1, borderColor: colors.hairline, backgroundColor: pressed ? colors.chip : colors.surface, gap: 6 })}>
            <Text variant="micro" tone="accent">NEXT UP</Text><Text variant="rowTitle">{upcoming.name}</Text>
            <Text variant="caption" tone="muted">{clubDateInput(upcoming.starts_at)} UK{upcoming.venue ? ` · ${upcoming.venue}` : ''}</Text>
          </Pressable> : <Text variant="caption" tone="muted" style={{ padding: layout.screenGutter }}>Nothing in the calendar yet.</Text>}
        </View>}
        {!management && <ClubCommunity key={club.id} overview={overview} sharedFeedback={state.status==='ready'&&state.refreshing?<LoadingState inset={false} variant="clubGames"/>:state.status==='ready'&&state.refreshError?<ErrorState state={state} onRetry={reload}/>:undefined} />}
      </>}
    </>}

    {panel === 'picker' && <ClubPicker clubs={choices} selected={club?.id} management={management} onChoose={choose}
      onFind={() => setPanel('directory')} onCreate={() => setPanel('create')} onClose={() => setPanel(null)} />}
    {panel === 'directory' && <ClubDirectory clubs={clubs} onChoose={id => { setSelected(id); setPanel(null); }} onClose={() => setPanel(null)} />}
    {panel === 'create' && management && <ClubCreation onCreated={async id => { await onClubsChanged?.(); selectClub(id); setPanel(null); toast('Club created'); }} onClose={() => setPanel(null)} />}
    {panel === 'options' && <BottomSheet visible title={club?.name ?? 'Club options'} onClose={() => setPanel(null)}>
      <ScrollView style={{ flexShrink: 1 }}>
        {managing && <NavigationRow label="Edit club details" onPress={() => setPanel('edit')} />}
        {!management && <NavigationRow label="Find or join a club" onPress={() => setPanel('directory')} />}
        {management && <NavigationRow label="Set up another club" detail="Only if you help run it and it isn’t already on OTB." onPress={() => setPanel('create')} />}
        {managing && <NavigationRow label="Invite members" onPress={async () => {
          setPanel(null); try { await Clipboard.setStringAsync(`otb://club/join/${club.id}`); toast('Invite link copied'); } catch { toast('Couldn’t copy the link'); }
        }} />}
        {managing && overview && <NavigationRow label="Content reports" onPress={() => navigation.navigate('ClubReports',{clubId:club.id})} />}
        {club?.status === 'approved' && club.role !== 'owner' && <NavigationRow label="Leave club" tone="destructive" onPress={() => setPanel('leave')} />}
        {club?.role === 'owner' && managing && <>
          <NavigationRow label="Transfer ownership" onPress={() => { setPanel(null); navigation.navigate('Members', { clubId: club.id }); }} />
          <NavigationRow label="Delete club" tone="destructive" onPress={() => setPanel('delete')} />
        </>}
        {club?.role === 'owner' && <Text variant="caption" tone="muted" style={{ padding: 16 }}>Owners must transfer ownership before leaving. Switch to Club management in Settings to manage ownership or delete the club. Deleting a club requires confirmation and never deletes members’ original games.</Text>}
        {management && <NavigationRow label="Account settings" onPress={() => { setPanel(null); navigation.navigate('Settings'); }} />}
      </ScrollView>
    </BottomSheet>}
    {panel === 'edit' && managing && club && <ClubEdit club={club} onClose={() => setPanel(null)}
      onSaved={() => { setPanel(null); void reload(); void onClubsChanged?.(); toast('Club details updated'); }} />}
    {(panel === 'leave' || panel === 'delete') && club && <ClubExitConfirmation club={club} deleting={panel === 'delete'}
      onClose={() => setPanel(null)} onConfirm={async confirmation => {
        if (panel === 'delete') await deleteClub(club.id, confirmation); else await manageMember(club.id, 'leave');
        await onClubsChanged?.();
        setPanel(null); setSelected(null); if (management) selectClub(null);
        await reload(); toast(panel === 'delete' ? 'Club deleted. Original games were kept.' : 'You’ve left the club');
      }} />}

  </Screen>;
}
