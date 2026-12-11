import {useRef,useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {FocusedScreen} from '@/components/layout/FocusedScreen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {CheckboxRow} from '@/components/ui/CheckboxRow';
import {LegalLinks} from '@/features/legal/LegalLinks';
import {behaviourRules} from '@/features/moderation/behaviourRules';
import {acceptBehaviourRules} from '@/features/moderation/safetyRepository';
import {useAuth} from '@/features/auth/useAuth';
import {useLoadedProfile,useProfile} from '@/features/profile/useProfile';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
export function BehaviourRulesScreen(){
 const profile=useLoadedProfile();const {reload}=useProfile();const {signOut}=useAuth();const navigation=useNavigation();
 const [accepted,setAccepted]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);const pending=useRef(false);
 const suspended=profile?.safety?.suspended===true;
 async function save(){if(!profile||!accepted||pending.current)return;pending.current=true;setBusy(true);setError(null);
  try{await acceptBehaviourRules(profile.id);await reload();}catch(e){setError(getErrorMessage(e,'Couldn’t record your acceptance. Please try again.'));}finally{pending.current=false;setBusy(false);}
 }
 return <FocusedScreen header={<ScreenHeader backLabel="Sign out" onBack={()=>void signOut()}/>} actions={<>
  {!suspended&&<Button label={busy?'Saving…':'Accept and continue'} disabled={!accepted||busy} onPress={()=>void save()}/>}
  <Button label="Help and support" variant="ghost" onPress={()=>navigation.navigate('Help')}/>
  <Button label="Export my data" variant="ghost" onPress={()=>navigation.navigate('ExportData')}/>
  <Button label="Account and deletion options" variant="ghost" onPress={()=>navigation.navigate('AccountSettings')}/>
  <Button label="Check again" variant="ghost" onPress={()=>void reload()}/>
 </>}>
  <Text variant="screenTitle">{suspended?'Account suspended':behaviourRules.title}</Text>
  {suspended?<Text>Your account cannot publish or take part in OTB while suspended. Contact support to ask for the reason or appeal. You can still request your data and delete your account.</Text>:<>
   <Text>Before using OTB, read and accept these behaviour rules. We record the version and the time you accept.</Text>
   {behaviourRules.rules.map((rule,index)=><Text key={rule}>{index+1}. {rule}</Text>)}
   <CheckboxRow label="I agree to follow these behaviour rules" checked={accepted} onPress={()=>setAccepted(v=>!v)} disabled={busy}/>
   <Text variant="caption" tone="muted">Version {behaviourRules.version}. This agreement is about conduct. Privacy choices and permissions are managed separately.</Text>
  </>}
  <LegalLinks/>{error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
 </FocusedScreen>;
}

/** Readable after acceptance and without a signed-in account. */
export function BehaviourRulesInfoScreen(){
 return <FocusedScreen header={<ScreenHeader/>} actions={null}>
  <Text variant="screenTitle">{behaviourRules.title}</Text>
  {behaviourRules.rules.map((rule,index)=><Text key={rule}>{index+1}. {rule}</Text>)}
  <Text variant="caption" tone="muted">Version {behaviourRules.version}</Text><LegalLinks/>
 </FocusedScreen>;
}
