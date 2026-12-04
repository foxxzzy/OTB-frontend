import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useRef,useState} from 'react';
import {Keyboard,ScrollView,View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {BackButton} from '@/components/layout/BackButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {ChoiceRow} from '@/components/ui/ChoiceRow';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {getFixture,inviteFixturePlayers} from '@/features/club/fixtureRepository';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {invitationRecipients,isActiveUpcomingFixture} from '@/features/club/fixtureWorkflow';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {ClubPlayerPicker} from './components/ClubPlayerPicker';
import {FormField} from '@/components/ui/FormField';
import {useFormValidation} from '@/hooks/useFormValidation';

export function FixtureInvitationsScreen({route,navigation}:RootScreenProps<'FixtureInvitations'>) {
  const load=useCallback((signal?:AbortSignal)=>getFixture(route.params.fixtureId,signal),[route.params.fixtureId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load availability requests.',20_000);
  const data=state.status==='ready'?state.data:null;const f=data?.fixture;
  const [mode,setMode]=useState<'team'|'everyone'|'players'>(route.params.audience ?? 'team'),[teamId,setTeamId]=useState<string|null>(null),[extras,setExtras]=useState<string[]>([]);
  const [compose,setCompose]=useState(!!route.params.replacementBoard),[choosingTeam,setChoosingTeam]=useState(false),[changed,setChanged]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [review,setReview]=useState<{fixture:LeagueFixture;ids:string[]}|null>(null);
  const pending=useRef(false);const leave=useUnsavedChanges(changed,busy);
  const team=data?.teams.find(t=>t.id===(teamId ?? f?.team_id));
  const base=mode==='team'?team?.memberIds ?? []:mode==='everyone'?data?.members.map(m=>m.id) ?? []:[];
  const recipients=invitationRecipients(mode,team?.memberIds ?? [],data?.members.map(m=>m.id) ?? [],extras);
  const validation=useFormValidation({recipients:recipients.length?undefined:'Choose at least one club member to invite.'});
  const composing=compose || data?.invitations.length===0;
  const canInvite=!!f && f.canManage && isActiveUpcomingFixture(f);
  const groups=[{key:'available',title:'Available'},{key:'conditional',title:'Would switch if selected'},{key:'awaiting',title:'Awaiting response'},{key:'unavailable',title:'Unavailable'},{key:'not_selected',title:'Not selected'}] as const;
  return <Screen header={<ScreenHeader/>} onRefresh={()=>{if(!changed)void reload();}}>
    <View style={{padding:layout.screenGutter,gap:18}}>
      <Text variant="screenTitle">Availability</Text>
      {state.status==='loading' && <LoadingState inset={false} variant="members"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load availability" state={state} onRetry={reload}/>}
      {data && f && !f.canManage && <EmptyState title="Captain permission required" message="Only this team’s captain or a club administrator can manage requests."/>}
      {data && f?.canManage && <>
        <Text variant="bodyStrong">{f.teamName} vs {f.opponent}</Text>
        {route.params.replacementBoard?<Text tone="secondary">Find a replacement for Board {route.params.replacementBoard}. Ask any team or approved player in {f.clubName}. Available replacements will still confirm their selection separately.</Text>:<Text tone="secondary">{f.availabilitySummary?.available ?? 0} available · {f.availabilitySummary?.conditional ?? 0} would switch · {f.availabilitySummary?.unavailable ?? 0} unavailable · {f.availabilitySummary?.awaiting ?? 0} awaiting</Text>}
        {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
        {!canInvite && <Text tone="muted">Requests are closed for this fixture.</Text>}
        {canInvite && !composing && <Button label="Invite more players" onPress={()=>setCompose(true)}/>}
        {canInvite && composing && !review && <>
          <FormField label="Recipients" required {...validation.field('recipients')}>
          <Text variant="pageTitle">Who would you like to ask?</Text>
          <ChoiceRow label="Specific team" description="Team members, plus anyone else you choose." selected={mode==='team'} onPress={()=>{setMode('team');setChanged(true);}}/>
          <ChoiceRow label="Everyone" description="All approved members of this club." selected={mode==='everyone'} onPress={()=>{setMode('everyone');setChanged(true);}}/>
          <ChoiceRow label="Specific players" description="Find and choose individual club members." selected={mode==='players'} onPress={()=>{setMode('players');setChanged(true);}}/>
          {mode==='team' && <><Button label={team?`${team.name} · ${team.memberIds.length} players  ▾`:'Choose a team'} multiline variant="secondary" onPress={()=>setChoosingTeam(true)}/>
            {team && <Text tone="secondary">{data.members.filter(m=>team.memberIds.includes(m.id)).map(m=>m.name).join(', ') || 'This team has no players yet.'}</Text>}</>}
          {mode==='everyone' && <Text tone="secondary">All {data.members.length} eligible club members are included. There are no additional club members to add.</Text>}
          {mode!=='everyone' && <><Text variant="bodyStrong">{mode==='players'?'Choose players':'Extra players · optional'}</Text>
            <ClubPlayerPicker members={data.members.filter(m=>!base.includes(m.id))} selectedIds={extras} disabled={busy}
              onToggle={id=>{setExtras(current=>current.includes(id)?current.filter(value=>value!==id):[...current,id]);setChanged(true);}}/></>}
          </FormField>
          <Button multiline label={`Review ${recipients.length} recipient${recipients.length===1?'':'s'}`} disabled={busy}
            onPress={()=>{if(!validation.validate())return;Keyboard.dismiss();setChanged(true);setReview({fixture:f,ids:recipients});}}/>
        </>}
        {canInvite && review && <>
          <Text variant="pageTitle">Ready to send?</Text>
          <Text>{review.ids.length} unique players. Open invitations keep their replies. Previously available players can be asked again without repeating availability; other reopened invitations need a new reply.</Text>
          {data.members.filter(m=>review.ids.includes(m.id)).map(m=><Text key={m.id}>✓ {m.name}{data.invitations.some(i=>i.profile_id===m.id)?' · already invited':''}</Text>)}
          <Button multiline label={busy?'Sending…':'Send availability requests'} disabled={busy} onPress={async()=>{
            if(pending.current)return;pending.current=true;setBusy(true);setError('');
            try{await inviteFixturePlayers(review.fixture,{mode,recipient_team_id:mode==='team'?team?.id ?? null:null,extra_ids:extras,preview_ids:review.ids,...(route.params.replacementBoard?{replacement_board:route.params.replacementBoard}:{})});setChanged(false);leave(()=>navigation.goBack());}
            catch(e){setError(getErrorMessage(e,'Couldn’t send requests. Review the list and try again.'));setReview(null);await reload();}
            finally{pending.current=false;setBusy(false);}
          }}/>
          <Button label="Change recipients" variant="secondary" disabled={busy} onPress={()=>setReview(null)}/>
        </>}
        {!review && data.invitations.length>0 && groups.map(group=>{
          const rows=data.invitations.filter(i=>(i.selection_status==='not_selected'?'not_selected':i.response)===group.key);
          return rows.length>0?<View key={group.key} style={{gap:10}}><Text variant="pageTitle">{group.title} · {rows.length}</Text>
            {rows.map(i=><View key={i.profile_id} style={{paddingVertical:8,gap:4}}><Text variant="bodyStrong">{i.name}</Text>
              <Text variant="caption" tone="secondary">{data.assignments.some(a=>a.profile_id===i.profile_id)?'In the lineup':i.selection_status==='not_selected'?'Not in the current lineup':i.response==='awaiting'?'No availability reply yet':'Availability reply received'}</Text>
            </View>)}
          </View>:null;
        })}
        {!review && data.invitations.length>0 && <Button label="Choose lineup" variant="secondary" onPress={()=>navigation.navigate('FixtureLineup',{fixtureId:f.id})}/>}
      </>}
    </View>
    {choosingTeam && data && <BottomSheet visible title="Invite a team" headerLeading={<BackButton onPress={()=>setChoosingTeam(false)}/>} onClose={()=>setChoosingTeam(false)}><ScrollView style={{flexShrink:1}}>
      {data.teams.map(t=><NavigationRow key={t.id} label={t.name} detail={`${t.memberIds.length} team members`} value={t.id===team?.id?'Selected':''} onPress={()=>{setTeamId(t.id);setChanged(true);setChoosingTeam(false);}}/>)}
    </ScrollView></BottomSheet>}
  </Screen>;
}
