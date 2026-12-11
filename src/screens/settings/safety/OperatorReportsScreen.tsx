import {useCallback,useRef,useState} from 'react';
import {View} from 'react-native';
import {SettingsPage} from '../components/SettingsPage';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {TextField} from '@/components/ui/TextField';
import {CheckboxRow} from '@/components/ui/CheckboxRow';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useFocusedData} from '@/hooks/useFocusedData';
import {operatorReports,operatorAction,reportContext,type OperatorReport,type SafetyAction} from '@/features/moderation/safetyRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
function ReportContext({id}:{id:string}){
 const load=useCallback((signal?:AbortSignal)=>reportContext(id,signal),[id]);const {state,reload}=useFocusedData(load,'Couldn’t load reported content.',0);
 if(state.status==='error'||state.status==='ready'&&state.refreshError)return <ErrorState state={state} onRetry={reload}/>;
 if(state.status!=='ready'||state.refreshing)return <LoadingState variant="detail"/>;
 return <><Text variant="bodyStrong">{state.data.title}</Text><Text>{state.data.text}</Text></>;
}
export function OperatorReportsScreen(){
 const [page,setPage]=useState(0),[selected,setSelected]=useState<OperatorReport|null>(null),[note,setNote]=useState(''),[confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);const pending=useRef(false);
 const load=useCallback((signal?:AbortSignal)=>operatorReports(page,signal),[page]);const {state,reload,reloadAfterMutation}=useFocusedData(load,'Couldn’t load operator reports.',0);
 const rows=state.status==='ready'&&!state.refreshing&&!state.refreshError?state.data:null;
 async function act(action:SafetyAction){if(!selected||pending.current||!note.trim())return;if(['remove','suspend','reinstate','allow_correction'].includes(action)&&!confirmed)return;
  pending.current=true;setBusy(true);setError(null);try{await operatorAction(selected.id,action,note);setSelected(null);await reloadAfterMutation();}catch(e){setError(getErrorMessage(e,'Couldn’t apply this decision.'));}finally{pending.current=false;setBusy(false);}
 }
 return <SettingsPage title="OTB safety review" intro="Private operator queue. Review the content and context, record your decision, and notify affected users through the support process. Closing a report alone does not remove content.">
  {(state.status==='loading'||state.status==='ready'&&state.refreshing)&&<LoadingState variant="detail"/>}
  {(state.status==='error'||state.status==='ready'&&state.refreshError)&&<ErrorState state={state} onRetry={reload}/>}
  {rows&&<>{!rows.length&&<Text>No reports on this page.</Text>}{rows.slice(0,30).map(r=><View key={r.id} style={{padding:16,gap:8}}>
   <Text variant="bodyStrong">{r.type} · {r.status}</Text><Text>{r.reason}</Text><Text>{r.explanation}</Text>
   {(r.decisionNote||r.resolutionNote)&&<Text tone="secondary">Previous decision: {r.decisionNote||r.resolutionNote}</Text>}
   <Button label="Review content and take action" variant="secondary" onPress={()=>{setSelected(r);setNote('');setError(null);setConfirmed(false);}}/>
  </View>)}<View style={{flexDirection:'row',gap:12}}>{page>0&&<Button label="Previous page" variant="link" onPress={()=>setPage(p=>p-1)}/>}{rows.length>30&&<Button label="Next page" variant="link" onPress={()=>setPage(p=>p+1)}/>}</View></>}
  {selected&&rows&&<BottomSheet visible title="Review reported content" onClose={()=>{if(!pending.current)setSelected(null);}}>
   <View style={{gap:12,padding:12}}><ReportContext key={selected.id} id={selected.id}/>
    <TextField label="Decision and reason" value={note} onChangeText={setNote} editable={!busy} maxLength={1000}/>
    <CheckboxRow label="I have reviewed the evidence and consequences of this action" checked={confirmed} onPress={()=>setConfirmed(v=>!v)} disabled={busy}/>
    <Text tone="secondary">Removal clears the reported account name, removes a game share, or clears and cancels the reported fixture or event. For recurring events, the whole series and its occurrences are removed. Suspended accounts cannot publish or participate; data rights remain available. Reinstatement does not restore removed content.</Text>
    {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
    <Button label="Remove reported content" disabled={busy||!confirmed||!note.trim()} onPress={()=>void act('remove')}/>
    {selected.type==='account'&&<><Button label="Suspend account" variant="secondary" disabled={busy||!confirmed||!note.trim()} onPress={()=>void act('suspend')}/><Button label="Reinstate account" variant="secondary" disabled={busy||!confirmed||!note.trim()} onPress={()=>void act('reinstate')}/></>}
    {selected.type!=='account'&&<Button label="Allow corrected content after appeal" variant="secondary" disabled={busy||!confirmed||!note.trim()} onPress={()=>void act('allow_correction')}/>}
    <Text tone="muted">Allowing correction lifts the edit restriction. It keeps the removed item withdrawn or cancelled until its owner reviews and republishes corrected content.</Text>
    <Button label="Resolve without removal" variant="secondary" disabled={busy||!note.trim()} onPress={()=>void act('resolve')}/>
    <Button label="Dismiss report" variant="ghost" disabled={busy||!note.trim()} onPress={()=>void act('dismiss')}/>
   </View>
  </BottomSheet>}
 </SettingsPage>;
}
