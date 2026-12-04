import {ErrorState} from '@/components/ui/RequestFeedback';
import {FormField,FormScrollView} from '@/components/ui/FormField';
import {useCallback,useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {BackButton} from '@/components/layout/BackButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {ChoiceRow} from '@/components/ui/ChoiceRow';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getFixture,setFixtureBoard,fixtureAction,removeFixturePlayer} from '@/features/club/fixtureRepository';
import type {FixtureAssignment,LeagueFixture} from '@/features/club/fixtureTypes';
import {fixtureAssignmentLabel as assignmentLabel,isActiveUpcomingFixture} from '@/features/club/fixtureWorkflow';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges,confirmDiscardChanges} from '@/hooks/useUnsavedChanges';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout,useTheme} from '@/styles';
import {ClubPlayerPicker} from './components/ClubPlayerPicker';
import {FixtureReadinessNotice} from './components/FixtureReadinessNotice';
import {useFormValidation} from '@/hooks/useFormValidation';

type BoardEdit={board:number;fixture:LeagueFixture;assignment:FixtureAssignment|null};
export function FixtureLineupScreen({route,navigation}:RootScreenProps<'FixtureLineup'>) {
  const toast=useToast();const {colors}=useTheme();
  const load=useCallback((signal?:AbortSignal)=>getFixture(route.params.fixtureId,signal),[route.params.fixtureId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load the lineup.',20_000);
  const data=state.status==='ready'?state.data:null;const f=data?.fixture;
  const [panel,setPanel]=useState<'lineup'|'confirmations'>(route.params.panel ?? 'lineup');
  const [edit,setEdit]=useState<BoardEdit|null>(null);
  const [player,setPlayer]=useState<string|null>(null),[colour,setColour]=useState<'white'|'black'|null>(null);
  const [busy,setBusy]=useState(false),[review,setReview]=useState<LeagueFixture|null>(null);
  const [choice,setChoice]=useState<'options'|'otb'|'manual'>('options');
  const [name,setName]=useState(''),[ecf,setEcf]=useState(''),[notes,setNotes]=useState(''),[agreed,setAgreed]=useState(false),[destination,setDestination]=useState(1);
  const pending=useRef(false);
  const dirty=!!edit && (colour!==(edit.assignment?.colour ?? null) || (choice==='manual'
    ? name!==(edit.assignment?.manual_name ?? '') || ecf!==(edit.assignment?.manual_ecf_code ?? '') || notes!==(edit.assignment?.manual_notes ?? '') || agreed || destination!==edit.board
    : player!==(edit.assignment?.profile_id ?? null)));
  useUnsavedChanges(dirty || !!review,busy);
  const close=async()=>{if(!busy && (!dirty || await confirmDiscardChanges()))setEdit(null);};
  const canManage=!!f?.canManage;
  const open=(board:number)=>{
    if(!f || !canManage)return;
    validation.reset();
    const a=data?.assignments.find(a=>a.board===board) ?? null;
    setPlayer(a?.profile_id ?? null);setColour(a?.colour ?? null);setDestination(board);
    setName(a?.manual_name ?? '');setEcf(a?.manual_ecf_code ?? '');setNotes(a?.manual_notes ?? '');setAgreed(false);
    setChoice(a?.profile_id===null?'manual':'options');setEdit({board,fixture:f,assignment:a});
  };
  const openedBoard=useRef<string|null>(null);
  useEffect(()=>{
    const key=`${f?.id}:${route.params.board}`;
    if(f && canManage && route.params.board && key!==openedBoard.current){openedBoard.current=key;open(route.params.board);}
  },[f?.id,canManage,route.params.board]);
  const run=async(work:()=>Promise<unknown>)=>{
    if(pending.current)return;pending.current=true;setBusy(true);
    try{await work();setEdit(null);setReview(null);await reload();}
    catch(e){toast(getErrorMessage(e,'Couldn’t update the lineup.'));setEdit(null);setReview(null);await reload();}
    finally{pending.current=false;setBusy(false);}
  };
  const boards=f?.expected_boards?Array.from({length:f.expected_boards},(_,i)=>i+1):[];
  const closed=!!f && (!['scheduled','postponed'].includes(f.status) || !!f.starts_at && Date.parse(f.starts_at)<=Date.now());
  const pendingRequests=data?.assignments.filter(a=>a.profile_id!==null && a.response==='awaiting' && a.confirmation_requested_at===null) ?? [];
  const candidates=data?.members.filter(m=>data.invitations.some(i=>i.profile_id===m.id && i.selection_status!=='not_selected' && (i.response==='conditional' || i.response==='available' && !m.conflict)) && !data.assignments.some(a=>a.profile_id===m.id && a.response==='declined'))
    .map(m=>({...m,detail:data.invitations.some(i=>i.profile_id===m.id && i.response==='conditional')?'Would switch if selected':data.assignments.some(a=>a.profile_id===m.id)?'Available · already in lineup':'Available'})) ?? [];
  const validation=useFormValidation({
    name:choice==='manual' && !name.trim()?'Enter the player’s name.':undefined,
    ecf:choice==='manual' && ecf.trim() && !/^\d{6}[A-L]?$/i.test(ecf.trim())?'Enter six digits with an optional A–L suffix.':undefined,
    agreed:choice==='manual' && !agreed?'Confirm that this player has agreed to play.':undefined,
    player:choice==='otb' && (!player || !candidates.some(m=>m.id===player))?'Choose an available player.':undefined,
  });
  const needsFinalise=!!f && (f.workflow_stage!=='confirmation' || data?.invitations.some(i=>i.selection_status==='pending' && !data.assignments.some(a=>a.profile_id===i.profile_id)));
  const replacing=!!edit && (edit.assignment?.response==='declined' || edit.fixture.workflow_stage==='confirmation' || edit.fixture.readiness?.unavailableBoards?.includes(edit.board));
  const ask=(mode:'team'|'everyone'|'players')=>{
    if(!edit || !f)return;
    const board=edit.board;setEdit(null);
    navigation.navigate('FixtureInvitations',{fixtureId:f.id,replacementBoard:board,audience:mode});
  };
  return <Screen header={<ScreenHeader/>} onRefresh={()=>{if(!edit && !review)void reload();}}>
    <View style={{padding:layout.screenGutter,gap:16}}>
      <Text variant="screenTitle">{panel==='confirmations'?'Confirmations':'Your lineup'}</Text>
      {state.status==='loading' && <LoadingState inset={false} variant="members"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load lineup" state={state} onRetry={reload}/>}
      {data && f && !canManage && <EmptyState title="Captain permission required" message="Only this team’s captain or a club administrator can select players."/>}
      {data && f && canManage && <>
        <Text variant="bodyStrong">{f.teamName} vs {f.opponent}</Text>
        <FixtureReadinessNotice fixture={f}/>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
          <Button label="Lineup" size="small" variant={panel==='lineup'?'primary':'secondary'} onPress={()=>setPanel('lineup')}/>
          <Button label="Confirmations" size="small" variant={panel==='confirmations'?'primary':'secondary'} onPress={()=>setPanel('confirmations')}/>
        </View>
        {!boards.length && <EmptyState title="Set the number of boards" message="Add the board count before selecting players." action={{label:'Edit fixture',onPress:()=>navigation.navigate('FixtureEdit',{clubId:f.club_id,fixtureId:f.id})}}/>}
        {boards.map(board=>{
          const a=data.assignments.find(a=>a.board===board);
          const blocked=f.readiness?.unavailableBoards?.includes(board);
          return <View key={board} style={{padding:16,borderRadius:16,borderWidth:1,borderColor:colors.hairline,backgroundColor:colors.surface,gap:8}}>
            <Text variant="sectionLabel" tone="muted">Board {board}{a?.colour?` · ${a.colour}`:''}</Text>
            <Text variant="rowTitle">{a?.name ?? 'Empty'}</Text>
            {a && <Text tone={blocked || a.response==='declined'?'loss':a.response==='confirmed'?'win':'secondary'}>{blocked?'Player is unavailable':a.mayWithdraw?'Confirmed · May withdraw':a.conditional && a.response==='awaiting'?'Awaiting player decision':assignmentLabel(a)}</Text>}
            {(a?.response==='declined' || blocked) && <Text tone="secondary">{a?.name} can’t play. Choose a replacement or ask more club players.</Text>}
            {!closed && <Button multiline size="small" label={a?.response==='declined' || blocked?'Find replacement':a?.profile_id===null?'Edit player':a?'Change player':'Choose player'} variant="secondary" disabled={busy} style={{alignSelf:'flex-start'}} onPress={()=>open(board)}/>}
          </View>;
        })}
        {data.assignments.filter(a=>a.board===null || a.board>boards.length).map(a=><View key={a.id ?? a.profile_id} style={{gap:6}}>
          <Text tone="loss">{a.name} needs a board.</Text>
          {a.profile_id && !closed && <Button label="Remove selection" variant="secondary" disabled={busy} onPress={()=>run(()=>removeFixturePlayer(f,a.profile_id!,a.updated_at))}/>}
        </View>)}
        {!closed && <Button label="Availability & invitations" variant="link" multiline style={{alignSelf:'flex-start'}} onPress={()=>navigation.navigate('FixtureInvitations',{fixtureId:f.id})}/>}
        {!review && !closed && isActiveUpcomingFixture(f) && data.assignments.length>0 && (pendingRequests.length>0 || needsFinalise) &&
          <Button label={pendingRequests.length?'Review confirmation requests':'Finalise lineup'} multiline disabled={busy} onPress={()=>setReview(f)}/>}
        {review && !closed && <View style={{gap:12}}>
          <Text variant="pageTitle">Ready to ask your players?</Text>
          {data.assignments.map(a=><Text key={a.id ?? a.profile_id}>Board {a.board ?? 'not set'} · {a.name} · {a.mayWithdraw?'Confirmed · May withdraw':a.conditional && a.response==='awaiting'?'Awaiting player decision':assignmentLabel(a)}</Text>)}
          <Text tone="secondary">Only players who haven’t been asked will receive a request. Other confirmations stay the same. Unselected players will leave Upcoming.</Text>
          <Button multiline label={busy?'Sending…':pendingRequests.length?'Send confirmation requests':'Finalise lineup'} disabled={busy} onPress={()=>run(()=>fixtureAction(review,'confirmations'))}/>
          <Button label="Keep preparing" variant="secondary" disabled={busy} onPress={()=>setReview(null)}/>
        </View>}
      </>}
    </View>
    {edit && data && canManage && !closed && <BottomSheet visible title={`Board ${edit.board}${edit.assignment?.response==='declined'?' · Replacement':''}`} headerLeading={<BackButton onPress={()=>{void close();}}/>} onClose={()=>{void close();}}>
      <FormScrollView automaticallyAdjustKeyboardInsets={false} style={{flexShrink:1}} contentContainerStyle={{gap:14,paddingTop:12}} keyboardShouldPersistTaps="handled">
        {choice==='options' && <>
          {candidates.length>0?<Button multiline label="Choose an available OTB player" onPress={()=>setChoice('otb')}/>:<EmptyState title="No players available yet" message="Once players respond, you’ll be able to assign them to a board."/>}
          <Button label="Ask everyone in this club" multiline variant="secondary" onPress={()=>ask('everyone')}/>
          <Button label="Ask a specific team" variant="secondary" onPress={()=>ask('team')}/>
          <Button label="Ask specific players" variant="secondary" onPress={()=>ask('players')}/>
          <Button label="Add a player without an OTB account" multiline variant="link" onPress={()=>setChoice('manual')}/>
        </>}
        {choice==='otb' && <>
          <Text tone="secondary">Choose someone who is available or willing to switch. Players who would switch keep their existing place until they confirm. Choosing someone on another board swaps places.</Text>
          <FormField label="Available player" required {...validation.field('player')}><ClubPlayerPicker members={candidates} selectedIds={player?[player]:[]} disabled={busy} onToggle={id=>setPlayer(id)}/></FormField>
        </>}
        {choice==='manual' && <>
          <TextField label="Player’s name" required {...validation.field('name')} value={name} onChangeText={setName} maxLength={200} editable={!busy}/>
          <TextField label="ECF code" {...validation.field('ecf')} labelHint="optional" value={ecf} onChangeText={setEcf} maxLength={7} autoCapitalize="characters" editable={!busy}/>
          <TextField label="Notes" labelHint="optional · visible with the lineup" value={notes} onChangeText={setNotes} maxLength={1000} multiline editable={!busy}/>
          {edit.assignment?.profile_id===null && <><Text variant="bodyStrong">Board</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{boards.map(b=><Button key={b} label={String(b)} size="small" accessibilityLabel={`Board ${b}`} disabled={busy} variant={destination===b?'primary':'secondary'} onPress={()=>setDestination(b)}/>)}</View></>}
          <FormField required label="Player agreement" {...validation.field('agreed')}><ChoiceRow label="They’ve agreed to play outside OTB" description="You are confirming this player yourself. OTB cannot check their other commitments." selected={agreed} onPress={()=>{if(!busy)setAgreed(!agreed);}}/></FormField>
        </>}
        {choice!=='options' && <>
          <Text variant="bodyStrong">Colour · optional</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([{value:null,label:'Not set'},{value:'white',label:'White'},{value:'black',label:'Black'}] as const).map(c=><Button key={c.label} label={c.label} size="small" disabled={busy} variant={colour===c.value?'primary':'secondary'} onPress={()=>setColour(c.value)}/>)}</View>
          <Button multiline label={choice==='manual'?'Save captain-confirmed player':replacing?'Select and request confirmation':'Save board'}
            disabled={busy}
            onPress={()=>{if(!validation.validate())return;return run(()=>choice==='manual'?setFixtureBoard(edit.fixture,destination,null,colour,{manual:{name:name.trim(),ecf_code:ecf.trim().toUpperCase()||null,notes:notes.trim()||null,agreed},...(edit.assignment?.profile_id===null?{manual_id:edit.assignment.id}:{})})
              :setFixtureBoard(edit.fixture,edit.board,player,colour,replacing?{request_confirmation:true}:undefined));}}/>
          <Button label="Other options" variant="link" disabled={busy} onPress={()=>setChoice('options')}/>
        </>}
        {edit.assignment && <Button label="Remove player from this board" multiline variant="destructive" disabled={busy} onPress={()=>run(()=>setFixtureBoard(edit.fixture,edit.board,null,null))}/>}
      </FormScrollView>
    </BottomSheet>}
  </Screen>;
}
