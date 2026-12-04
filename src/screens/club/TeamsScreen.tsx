import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useRef,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {createTeam,listTeams} from '@/features/club/fixtureRepository';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {useFormValidation} from '@/hooks/useFormValidation';

export function TeamsScreen({route,navigation}:RootScreenProps<'Teams'>) {
  const {mode}=useWorkspace();
  const load=useCallback((signal?:AbortSignal)=>listTeams(route.params.clubId,signal),[route.params.clubId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load club teams.',30_000);
  const [creating,setCreating]=useState(false),[name,setName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const pending=useRef(false);
  const validation=useFormValidation({name:name.trim()?undefined:'Enter a team name.'});
  useUnsavedChanges(creating && !!name.trim(),busy);
  const data=state.status==='ready'?state.data:null;
  const admin=mode==='club' && data?.isAdmin;
  return <Screen header={<ScreenHeader backLabel="Back"/>} onRefresh={()=>{void reload();}}>
    <View style={{padding:layout.screenGutter,gap:18}}>
      <Text variant="sectionLabel" tone="accent">{data?.clubName ?? 'Club management'}</Text>
      <Text variant="screenTitle">Teams & captains</Text>
      <Text tone="secondary">Give each team a captain and a group of players. Players can belong to more than one team.</Text>
      {state.status==='loading' && <LoadingState inset={false} variant="members"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load teams" state={state} onRetry={reload}/>}
      {admin && !creating && <Button label="Create team" onPress={()=>{validation.reset();setCreating(true);}}/>}
      {admin && creating && <View style={{gap:12}}>
        <TextField label="Team name" required {...validation.field('name')} placeholder="e.g. Kingston A" value={name} onChangeText={setName} maxLength={100} editable={!busy}/>
        {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
        <Button label={busy?'Creating…':'Create team'} disabled={busy} onPress={async()=>{
          if(!validation.validate())return;
          if(pending.current)return;pending.current=true;setBusy(true);setError('');
          try{const team=await createTeam(route.params.clubId,name.trim());setName('');setCreating(false);void reload();navigation.navigate('TeamDetails',{clubId:route.params.clubId,teamId:team.id});}
          catch(e){setError(getErrorMessage(e,'Couldn’t create the team.'));}finally{pending.current=false;setBusy(false);}
        }}/>
      </View>}
      {data && !data.teams.length && <EmptyState title="No teams yet" message={admin?'Create a team, add club members, then appoint its captain.':'A club administrator can create teams and appoint captains.'}/>}
    </View>
    {data?.teams.map(team=><NavigationRow key={team.id} label={team.name}
      detail={`${team.memberIds.length} players · ${team.captains.length ? `Captain: ${team.captains.map(id=>data.members.find(m=>m.id===id)?.name ?? 'Club member').join(', ')}` : 'No captain yet'}`}
      onPress={()=>navigation.navigate('TeamDetails',{clubId:route.params.clubId,teamId:team.id})}/>)}
  </Screen>;
}
