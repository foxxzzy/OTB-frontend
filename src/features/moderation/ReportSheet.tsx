import {useEffect,useRef,useState} from 'react';
import {Linking,ScrollView,View} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {CheckboxRow} from '@/components/ui/CheckboxRow';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {supportMailto,SUPPORT_EMAIL} from '@/features/legal/legalDocuments';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {CONTENT_REASONS,NAME_REASONS,submitReport,type ReportReason,type ReportTarget} from './reporting';

export function ReportSheet({target,onClose}:{target:ReportTarget;onClose:()=>void}){
 const account=target.type==='account';
 const [destination,setDestination]=useState<'club'|'otb'>(account||!target.clubId?'otb':'club');
 const [field,setField]=useState<'username'|'display_name'>('display_name');
 const [reason,setReason]=useState<ReportReason|null>(null),[explanation,setExplanation]=useState('');
 const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[error,setError]=useState<string|null>(null);
 const pending=useRef(false),mounted=useRef(true),toast=useToast();
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const close=()=>{if(!pending.current)onClose();};
 const send=async()=>{
  if(pending.current||saved)return;if(!reason){setError('Choose a reason for your report.');return;}
  pending.current=true;setBusy(true);setError(null);
  try{await submitReport(target,{destination,reason,explanation:explanation.trim(),...(account?{field}:{})});if(mounted.current){setSaved(true);setExplanation('');}}
  catch(e){if(mounted.current)setError(getErrorMessage(e,'Couldn’t send your report. Please try again.'));}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 };
 return <BottomSheet visible title={saved?'Report received':account?'Report name or username':'Report content'} onClose={close}>
  <ScrollView style={{flexShrink:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingTop:12,gap:14}}>
   {saved?<><Text accessibilityLiveRegion="polite">{destination==='otb'?'Your report has been saved privately for OTB review. It isn’t shared with club management.':'Your report has been sent to this club’s authorised management.'}</Text><Button label="Done" onPress={close}/></>:<>
    {account?<><Text variant="caption" tone="secondary">This report goes privately to OTB. Club management and the reported account cannot read it.</Text>
     <Text variant="bodyStrong">Which name?</Text><CheckboxRow label="Display name" checked={field==='display_name'} disabled={busy} onPress={()=>setField('display_name')}/><CheckboxRow label="Username" checked={field==='username'} disabled={busy} onPress={()=>setField('username')}/>
    </>:<View style={{gap:6}}><Text variant="bodyStrong">Send to</Text>
     {!!target.clubId&&<CheckboxRow label="Club management" checked={destination==='club'} disabled={busy} onPress={()=>setDestination('club')}/>}
     <CheckboxRow label="OTB privately" checked={destination==='otb'} disabled={busy} onPress={()=>setDestination('otb')}/>
     <Text variant="caption" tone="secondary">For concerns about club management, safeguarding or misuse of permissions, choose OTB privately. The club will not see that report.</Text>
    </View>}
    <Text variant="bodyStrong">Reason</Text>
    {(account?NAME_REASONS:CONTENT_REASONS).map(option=><CheckboxRow key={option.value} label={option.label} checked={reason===option.value} disabled={busy} onPress={()=>{setReason(option.value);setError(null);}}/>)}
    <TextField label="Explanation (optional)" value={explanation} onChangeText={setExplanation} multiline maxLength={1000} editable={!busy}/>
    <Text variant="caption" tone="muted">Include only the details needed to explain the concern. Don’t include dates of birth or other unnecessary personal information.</Text>
    {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
    <Button label={busy?'Submitting…':'Submit report'} disabled={busy} onPress={()=>void send()}/><Button label="Cancel" variant="ghost" disabled={busy} onPress={close}/>
   </>}
   <Button label="Email OTB support" variant="link" disabled={busy} onPress={()=>{void Linking.openURL(supportMailto('OTB content or account concern')).catch(()=>toast(`Contact ${SUPPORT_EMAIL}`));}}/>
  </ScrollView>
 </BottomSheet>;
}
