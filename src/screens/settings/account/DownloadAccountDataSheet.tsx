import {useEffect,useRef,useState} from 'react';
import {Linking,ScrollView} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {TextField} from '@/components/ui/TextField';
import {useAuth} from '@/features/auth/useAuth';
import {downloadAccountData} from '@/features/profile/accountExport';
import {supabase} from '@/lib/supabase/client';
import {shareTextFile} from '@/lib/share/shareFile';
import {normaliseError} from '@/lib/network/errors';
import {abortable,withDeadline} from '@/lib/network/requests';
import {supportMailto,SUPPORT_EMAIL} from '@/features/legal/legalDocuments';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {useAppearance} from '@/styles';

export function DownloadAccountDataSheet({onClose}:{onClose:()=>void}){
 const {state:auth}=useAuth(),{appearance}=useAppearance(),toast=useToast();
 const userId=auth.status==='signedIn'?auth.user.id:null;
 const [password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 const pending=useRef(false),mounted=useRef(true),controller=useRef<AbortController|null>(null);
 const latestUser=useRef(userId);latestUser.current=userId;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();};},[]);
 useEffect(()=>{setPassword('');setError(null);return()=>controller.current?.abort();},[userId]);
 const close=()=>{controller.current?.abort();setPassword('');onClose();};
 const download=async()=>{
  if(pending.current)return;if(!userId){setError('Please sign in to download your data.');return;}if(!password){setError('Enter your current password.');return;}
  const actor=userId,request=new AbortController();controller.current=request;pending.current=true;setBusy(true);setError(null);
  try{
   const data=await downloadAccountData(actor,password,request.signal);
   const session=await withDeadline(signal=>abortable(supabase.auth.getSession(),signal),5_000,request.signal);
   if(request.signal.aborted||!mounted.current||latestUser.current!==actor||session.error||session.data.session?.user.id!==actor)return;
   setPassword('');
   await shareTextFile({name:`otb-account-data-${Date.now()}.json`,content:JSON.stringify({...data,device_preferences:{appearance}},null,2),mimeType:'application/json',uti:'public.json',cleanupAfterSharing:true});
   if(mounted.current&&!request.signal.aborted&&latestUser.current===actor)onClose();
  }catch(failure){if(mounted.current&&latestUser.current===actor&&!request.signal.aborted){const problem=normaliseError(failure);if(problem.kind!=='cancelled')setError(problem.message);}}
  finally{pending.current=false;if(mounted.current)setBusy(false);if(controller.current===request)controller.current=null;}
 };
 return <BottomSheet visible title="Download all my data" onClose={close}>
  <ScrollView style={{flexShrink:1}} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingTop:12,gap:14}}>
   <Text>Your download includes your live account records: profile and birth information, games, chess history, memberships, fixtures, attendance, notifications, preferences, reports you submitted and stored uploads.</Text>
   <Text tone="secondary">The JSON file includes uploaded files as base64 data. It contains personal information, including your date of birth. Keep it somewhere safe.</Text>
   <Text variant="caption" tone="muted">Passwords, login tokens and other people’s confidential information are excluded. Provider logs, backups, support emails and information needing a manual privacy review can be requested from support.</Text>
   <TextField label="Current password" value={password} onChangeText={setPassword} secureTextEntry editable={!busy} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" maxLength={1024}/>
   {busy&&<Text accessibilityLiveRegion="polite" tone="secondary">Preparing your complete download. Larger accounts can take up to two minutes.</Text>}
   {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
   <Button label={busy?'Preparing download…':'Download my data'} disabled={busy} onPress={()=>void download()}/>
   <Button label={busy?'Cancel download':'Cancel'} variant="ghost" onPress={close}/>
   <Button label="Contact support" variant="link" disabled={busy} onPress={()=>{void Linking.openURL(supportMailto('OTB complete account data request')).catch(()=>toast(`Contact ${SUPPORT_EMAIL}`));}}/>
  </ScrollView>
 </BottomSheet>;
}
