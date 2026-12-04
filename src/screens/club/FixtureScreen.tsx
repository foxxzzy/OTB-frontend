import {ReportSheet} from '@/features/moderation/ReportSheet';
import {useCallback, useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {IconButton} from '@/components/ui/IconButton';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getFixture} from '@/features/club/fixtureRepository';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {captainFixtureStatus} from '@/features/club/fixtureWorkflow';
import {useFocusedData} from '@/hooks/useFocusedData';
import {makeStyles} from '@/styles';
import {FixtureAvailabilityReply} from './components/FixtureAvailabilityReply';
import {FixtureOverview} from './components/FixtureOverview';
import {FixtureTeamLineup} from './components/FixtureTeamLineup';
import {FixtureDeleteAction} from './components/FixtureDeleteAction';
import {FixtureReadinessNotice} from './components/FixtureReadinessNotice';

export function FixtureScreen({route, navigation}: RootScreenProps<'Fixture'>) {
 const {mode} = useWorkspace(), toast = useToast(), styles = useStyles();
 const load = useCallback((signal?: AbortSignal) => getFixture(route.params.fixtureId, signal), [route.params.fixtureId]);
 const {state, reload, reloadAfterMutation} = useFocusedData(load, 'Couldn’t load fixture.', 20_000);
 const [reporting,setReporting]=useState(false);
 const [options, setOptions] = useState(false), [notes, setNotes] = useState(false);
 const data = state.status === 'ready' ? state.data : null, f = data?.fixture;
 const managing = !route.params.respond && !!f?.canManage && (mode === 'club' || route.params.manage === true);
 const status = f ? f.captainStatus ?? captainFixtureStatus(f) : null;
 const next = () => {
  if (!f || !status) return;
  if (status.section === 'edit') navigation.navigate('FixtureEdit', {clubId: f.club_id, fixtureId: f.id});
  else if (status.section === 'availability') navigation.navigate('FixtureInvitations', {fixtureId: f.id, ...(status.board ? {replacementBoard: status.board} : {})});
  else navigation.navigate('FixtureLineup', {fixtureId: f.id, panel: status.section === 'confirmations' ? 'confirmations' : 'lineup', ...(status.board ? {board: status.board} : {})});
 };
 return <Screen header={<ScreenHeader backLabel="Fixtures" actions={f && <IconButton accessibilityLabel="Fixture options" onPress={() => setOptions(true)}><Text variant="rowTitle" style={{fontSize: 22}}>···</Text></IconButton>}/>} onRefresh={() => void reload()} refreshing={state.status === 'ready' && !!state.refreshing}>
  {state.status === 'loading' && <LoadingState variant="detail"/>}
  {state.status === 'error' && <ErrorState title="Couldn’t load fixture" state={state} onRetry={reload}/>}
  {data && f && <View style={styles.content}>
   <FixtureOverview fixture={f}/>
   {!!f.notes && <View><Button label={notes ? 'Hide fixture notes' : 'Fixture notes'} variant="link" size="small" onPress={() => setNotes(value => !value)}/>{notes && <Text tone="secondary">{f.notes}</Text>}</View>}
   {!f.selection && <View style={styles.section}>
    <Text variant="sheetTitle" accessibilityRole="header">Your availability</Text>
    <FixtureAvailabilityReply key={`${f.id}:${f.invitation?.request_round ?? 1}`} fixture={f} onChanged={reloadAfterMutation} showClosed/>
   </View>}
   <View style={styles.section}>
    <Text variant="sheetTitle" accessibilityRole="header">Team lineup</Text>
    <FixtureTeamLineup fixture={f} assignments={data.assignments} managing={managing} onChanged={reloadAfterMutation}/>
    {managing && <View style={styles.management}>
     <Text variant="sectionLabel" tone="secondary">Captain management</Text>
     <FixtureReadinessNotice fixture={f}/>
     {status?.tone !== 'muted' && <Button multiline label={status?.action ?? 'Review fixture'} onPress={next}/>}
     {(f.availabilitySummary?.invited ?? 0) > 0 && <>
      <Text variant="caption" tone="secondary">{f.availabilitySummary!.available} available · {f.availabilitySummary!.conditional ?? 0} would switch · {f.availabilitySummary!.unavailable} unavailable · {f.availabilitySummary!.awaiting} awaiting</Text>
      <Button label="View responses" variant="link" onPress={() => navigation.navigate('FixtureInvitations', {fixtureId: f.id})}/>
     </>}
     {data.assignments.length > 0 && <Button label="Manage lineup" variant="secondary" onPress={() => navigation.navigate('FixtureLineup', {fixtureId: f.id})}/>}
    </View>}
   </View>
  </View>}
  {options && f && <BottomSheet visible title="Fixture options" onClose={() => setOptions(false)}>
   {managing && <View style={{marginHorizontal: -20, paddingTop: 10}}><NavigationRow label="Edit fixture" onPress={() => {setOptions(false); navigation.navigate('FixtureEdit', {clubId: f.club_id, fixtureId: f.id});}}/></View>}
   {managing && <View style={{paddingTop: 18}}><FixtureDeleteAction fixture={f} onDeleted={() => {toast('Fixture deleted'); if (navigation.canGoBack()) navigation.goBack(); else if (mode === 'user') navigation.replace('Captain'); else navigation.replace('ClubFixtures', {clubId: f.club_id});}}/></View>}
   <NavigationRow label="Report" onPress={()=>{setOptions(false);setReporting(true);}}/>
  </BottomSheet>}
  {reporting && f && <ReportSheet target={{type:'fixture',targetId:f.id,clubId:f.club_id}} onClose={()=>setReporting(false)}/>}
 </Screen>;
}
const useStyles = makeStyles(theme => ({
 content: {paddingHorizontal: 20, paddingTop: 10, gap: 18},
 section: {padding: 16, borderRadius: 18, gap: 14, backgroundColor: theme.colors.surface},
 management: {marginTop: 6, paddingTop: 16, borderTopWidth: 1, borderColor: theme.colors.hairlineFaint, gap: 10},
}));
