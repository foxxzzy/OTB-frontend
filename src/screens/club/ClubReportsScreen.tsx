import {useCallback,useRef,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {TextField} from '@/components/ui/TextField';
import {SegmentedControl} from '@/components/ui/SegmentedControl';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {moderateShare} from '@/features/sharing/sharingRepository';
import {CONTENT_REASONS,listReports,resolveReport,type ReportRecord} from '@/features/moderation/reporting';

export function ClubReportsScreen({route,navigation}:RootScreenProps<'ClubReports'>){
 const {clubId}=route.params;const [page,setPage]=useState(0),[filter,setFilter]=useState<'pending'|'history'>('pending');
 const load=useCallback((signal?:AbortSignal)=>listReports(clubId,page,signal),[clubId,page]);
 const {state,reload,reloadAfterMutation}=useFocusedData(load,'Couldn’t load club reports.',0);
 const [selected,setSelected]=useState<ReportRecord|null>(null),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 const pending=useRef(false),toast=useToast();
 // Access is rechecked on each focus/refresh. Never show previously privileged rows while checking.
 const rows=state.status==='ready'&&!state.refreshing&&!state.refreshError?state.data:null;
 const run=async(action:()=>Promise<unknown>,message:string)=>{if(pending.current)return;pending.current=true;setBusy(true);setError(null);try{await action();setSelected(null);setNote('');toast(message);await reloadAfterMutation();}catch(e){setError(getErrorMessage(e,'Couldn’t update this report.'));}finally{pending.current=false;setBusy(false);}};
 const open=(r:ReportRecord)=>{
  if(!r.targetId)return;
  if(r.type==='share')navigation.navigate('SharedGame',{clubId,shareId:r.targetId});
  if(r.type==='fixture')navigation.navigate('Fixture',{fixtureId:r.targetId,manage:true});
  if(r.type==='event')navigation.navigate('Tournament',{tournamentId:r.targetId});
 };
 return <Screen header={<ScreenHeader backLabel="Club management"/>} onRefresh={()=>void reload()}>
  <View style={{padding:20,gap:16}}><Text variant="pageTitle">Content reports</Text><Text tone="secondary">Review concerns about this club’s shared games, fixtures and events. Private reports to OTB are not shown here.</Text>
   <SegmentedControl fill value={filter} onChange={setFilter} options={[{value:'pending',label:'Pending'},{value:'history',label:'History'}]}/>
   {(state.status==='loading'||state.status==='ready'&&state.refreshing)&&<LoadingState inset={false} variant="detail"/>}
   {(state.status==='error'||state.status==='ready'&&state.refreshError)&&<ErrorState state={state} onRetry={reload}/>}
   {rows&&<>
    {rows.slice(0,30).filter(r=>filter==='pending'?r.status==='pending':r.status!=='pending').map(r=><View key={r.id} style={{gap:8,paddingVertical:12}}>
     <Text variant="bodyStrong">{r.type==='share'?'Shared game':r.type==='fixture'?'Fixture':'Club event'} · {r.status}</Text>
     <Text>{CONTENT_REASONS.find(reason=>reason.value===r.reason)?.label??'Other'}</Text><Text tone="secondary">{r.explanation}</Text>
     <Text variant="caption" tone="muted">{new Date(r.createdAt).toLocaleDateString('en-GB')}</Text>
     {r.resolutionNote&&<Text tone="secondary">{r.resolutionNote}</Text>}
     {r.targetId&&<Button label="View affected content" variant="link" size="small" onPress={()=>open(r)}/>}
     {r.status==='pending'&&<Button label="Review report" variant="secondary" onPress={()=>{setSelected(r);setNote('');setError(null);}}/>}
    </View>)}
    {!rows.slice(0,30).some(r=>filter==='pending'?r.status==='pending':r.status!=='pending')&&<Text tone="muted">No {filter==='pending'?'pending reports':'resolved or dismissed reports'} on this page.</Text>}
    <View style={{flexDirection:'row',gap:10}}>{page>0&&<Button label="Previous page" variant="link" onPress={()=>{setSelected(null);setPage(p=>p-1);}}/>}{rows.length>30&&<Button label="Next page" variant="link" onPress={()=>{setSelected(null);setPage(p=>p+1);}}/>}</View>
   </>}
  </View>
  {selected&&rows&&<BottomSheet visible title="Review report" onClose={()=>{if(!pending.current)setSelected(null);}}>
   <View style={{paddingTop:12,gap:12}}><Text>Use the content’s existing edit or cancellation controls if action is needed. Resolving a report does not remove the content.</Text>
    <TextField label="Resolution note (optional)" value={note} onChangeText={setNote} maxLength={1000} editable={!busy}/>
    {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
    {selected.type==='share'&&selected.targetId&&<><Button label="Remove game from club feed" variant="secondary" disabled={busy} onPress={()=>void run(()=>moderateShare(clubId,selected.targetId!,'hide'),'Game removed from this club feed')}/><Button label="Restore game to club feed" variant="link" disabled={busy} onPress={()=>void run(()=>moderateShare(clubId,selected.targetId!,'restore'),'Game restored to this club feed')}/></>}
    <Button label={busy?'Saving…':'Resolve report'} disabled={busy} onPress={()=>void run(()=>resolveReport(selected.id,'resolved',note),'Report resolved')}/>
    <Button label="Dismiss report" variant="secondary" disabled={busy} onPress={()=>void run(()=>resolveReport(selected.id,'dismissed',note),'Report dismissed')}/>
   </View>
  </BottomSheet>}
 </Screen>;
}
