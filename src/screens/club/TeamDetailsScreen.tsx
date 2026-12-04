import {AccountReportAction} from '@/features/moderation/AccountReportAction';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {FormScrollView} from '@/components/ui/FormField';
import {useCallback,useRef,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {BackButton} from '@/components/layout/BackButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {listTeams,renameTeam,setTeamCaptain,setTeamMember,deleteTeam} from '@/features/club/fixtureRepository';
import type {ClubTeam} from '@/features/club/fixtureTypes';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {useFocusedData} from '@/hooks/useFocusedData';
import {confirmDiscardChanges,useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {ClubPlayerPicker} from './components/ClubPlayerPicker';
import {useFormValidation} from '@/hooks/useFormValidation';

export function TeamDetailsScreen({route,navigation}:RootScreenProps<'TeamDetails'>) {
  const {clubId,teamId}=route.params;
  const {mode}=useWorkspace();const toast=useToast();
  const load=useCallback((signal?:AbortSignal)=>listTeams(clubId,signal),[clubId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load the team.',30_000);
  const data=state.status==='ready'?state.data:null;
  const team=data?.teams.find(t=>t.id===teamId);
  const admin=mode==='club' && !!data?.isAdmin;
  const [panel,setPanel]=useState<'add'|'rename'|'delete'|null>(null),[name,setName]=useState(''),[player,setPlayer]=useState<string|null>(null),[removing,setRemoving]=useState(false),[busy,setBusy]=useState(false);
  const [changingCaptain,setChangingCaptain]=useState(false);
  const [editingTeam,setEditingTeam]=useState<ClubTeam|null>(null);
  const pending=useRef(false);
  const validation=useFormValidation({name:panel==='rename' && !name.trim()?'Enter a team name.':undefined});
  const dirty=panel==='rename' && name.trim()!==editingTeam?.name;
  const leave=useUnsavedChanges(dirty,busy);
  const close=async()=>{if(!busy && (!dirty || await confirmDiscardChanges()))setPanel(null);};
  const run=async(work:()=>Promise<unknown>)=>{
    if(pending.current)return;pending.current=true;setBusy(true);
    try{await work();setPlayer(null);setRemoving(false);await reload();}
    catch(e){toast(getErrorMessage(e,'Couldn’t update the team.'));setPlayer(null);await reload();}
    finally{pending.current=false;setBusy(false);}
  };
  return <Screen header={<ScreenHeader backLabel="Teams"/>} onRefresh={()=>{void reload();}}>
    <View style={{padding:layout.screenGutter,gap:16}}>
      {state.status==='loading' && <LoadingState inset={false} variant="members"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load team" state={state} onRetry={reload}/>}
      {data && !team && <EmptyState title="Team unavailable" message="This team may have been removed."/>}
      {team && data && <>
        <Text variant="sectionLabel" tone="accent">{data.clubName}</Text><Text variant="screenTitle">{team.name}</Text>
        <Text tone="secondary">{team.captains.length ? `Captain: ${data.members.find(m=>m.id===team.captains[0])?.name ?? 'Club member'}` : 'No captain appointed yet'}</Text>
        {team.captains.length>1 && <Text tone="loss">More than one captain is recorded. A club administrator must remove the extra appointment before applying the one-captain update.</Text>}
        {admin && <><Button label="Add players" onPress={()=>setPanel('add')}/><Button label="Rename team" variant="link" onPress={()=>{validation.reset();setEditingTeam(team);setName(team.name);setPanel('rename');}}/></>}
        <Text variant="pageTitle">Players · {team.memberIds.length}</Text>
        {!team.memberIds.length && <Text tone="secondary">Add club members to start building this team.</Text>}
      </>}
    </View>
    {team && data?.members.filter(m=>team.memberIds.includes(m.id)).map(m=><View key={m.id} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}>{admin?<NavigationRow label={m.name} detail={team.captains.includes(m.id)?'Team captain':'Team member'}
      onPress={()=>{setEditingTeam(team);setRemoving(false);setChangingCaptain(false);setPlayer(m.id);}}/>:<View style={{padding:layout.screenGutter,gap:6}}><Text variant="bodyStrong">{m.name}</Text><Text tone="secondary">{team.captains.includes(m.id)?'Team captain':'Team member'}</Text></View>}</View><AccountReportAction accountId={m.id} clubId={route.params.clubId}/></View>)}
    {admin && team && <View style={{paddingHorizontal:layout.screenGutter,marginTop:20}}>
      <Button label="Delete team" variant="destructive" disabled={busy} onPress={()=>{setEditingTeam(team);setPanel('delete');}}/>
    </View>}
    {admin && team && editingTeam && panel==='delete' && <BottomSheet visible title="Delete this team?" headerLeading={<BackButton onPress={()=>{if(!busy)setPanel(null);}}/>} onClose={()=>{if(!busy)setPanel(null);}}>
      <View style={{paddingTop:12,gap:14}}>
        <Text>Delete {editingTeam.name}? This permanently removes the team roster and captain appointment. Everyone remains a member of the club.</Text>
        <Text tone="secondary">Move or delete any fixtures for this team first. Team deletion will not remove matches, games or results.</Text>
        <Button label={busy?'Deleting…':'Delete team permanently'} variant="destructive" disabled={busy} onPress={async()=>{
          if(pending.current)return;pending.current=true;setBusy(true);
          try{await deleteTeam(editingTeam);toast('Team deleted');leave(()=>{if(navigation.canGoBack())navigation.goBack();else navigation.replace('Teams',{clubId});});}
          catch(e){toast(getErrorMessage(e,'Couldn’t delete the team.'));setPanel(null);await reload();}
          finally{pending.current=false;setBusy(false);}
        }}/>
        <Button label="Keep team" variant="secondary" disabled={busy} onPress={()=>setPanel(null)}/>
      </View>
    </BottomSheet>}
    {admin && team && data && panel==='add' && <BottomSheet visible title="Add team players" headerLeading={<BackButton onPress={()=>{if(!busy)setPanel(null);}}/>} onClose={()=>{if(!busy)setPanel(null);}}>
      <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{flexShrink:1}} contentContainerStyle={{paddingTop:12,gap:12}} keyboardShouldPersistTaps="handled">
        <Text tone="secondary">Tap a member to add them to {team.name}. Their other teams stay the same.</Text>
        <ClubPlayerPicker members={data.members.filter(m=>!team.memberIds.includes(m.id))} selectedIds={[]} disabled={busy} onToggle={id=>{void run(()=>setTeamMember(team,id,true));}}/>
        <Button label="Done" variant="secondary" disabled={busy} onPress={()=>setPanel(null)}/>
      </FormScrollView>
    </BottomSheet>}
    {admin && team && panel==='rename' && <BottomSheet visible title="Team name" headerLeading={<BackButton onPress={()=>{void close();}}/>} onClose={()=>{void close();}}>
      <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{flexShrink:1}} contentContainerStyle={{gap:14,paddingTop:12}}><TextField label="Name" required {...validation.field('name')} maxLength={100} value={name} onChangeText={setName} editable={!busy}/>
        <Button multiline label="Save team name" disabled={busy} onPress={()=>{if(validation.validate())return run(async()=>{await renameTeam(editingTeam ?? team,name.trim());setPanel(null);});}}/>
        <Button label="Cancel" variant="secondary" disabled={busy} onPress={()=>{void close();}}/>
      </FormScrollView>
    </BottomSheet>}
    {admin && team && player && editingTeam && <BottomSheet visible title={data?.members.find(m=>m.id===player)?.name ?? 'Team member'} headerLeading={<BackButton onPress={()=>{if(!busy)setPlayer(null);}}/>} onClose={()=>{if(!busy)setPlayer(null);}}>
      <View style={{gap:14,paddingTop:12}}>
        {changingCaptain && <Text>This replaces the current captain appointment. The previous captain remains a team and club member.</Text>}
        <Button multiline label={editingTeam.captains.includes(player)?'Remove captain responsibility':changingCaptain?'Confirm captain change':editingTeam.captains.length?'Change team captain':'Appoint team captain'} disabled={busy} onPress={()=>{
          if(!editingTeam.captains.includes(player) && editingTeam.captains.length>0 && !changingCaptain){setChangingCaptain(true);return;}
          void run(()=>setTeamCaptain(clubId,editingTeam.id,player,!editingTeam.captains.includes(player),editingTeam.updated_at,!editingTeam.captains.includes(player)));
        }}/>
        <Text tone="secondary">Only club administrators can change team membership or captains.</Text>
        {removing && <Text>This removes the player from this team and any captain appointment. They remain a member of the club.</Text>}
        <Button multiline label={removing?'Confirm removal from team':'Remove from team'} variant="destructive" disabled={busy} onPress={()=>{if(!removing)setRemoving(true);else void run(()=>setTeamMember(editingTeam,player,false));}}/>
      </View>
    </BottomSheet>}
  </Screen>;
}
