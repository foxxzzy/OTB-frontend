import {LegalLinks} from '@/features/legal/LegalLinks';
import {useRef,useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {FocusedScreen} from '@/components/layout/FocusedScreen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {BirthDateField} from '@/features/profile/BirthDateField';
import {useAuth} from '@/features/auth/useAuth';
import {useLoadedProfile,useProfile} from '@/features/profile/useProfile';
import {IdentityFields,identityFieldErrors,type IdentityValues} from '@/features/profile/components/IdentityFields';
import {ChessIdFields} from '@/features/profile/components/ChessIdFields';
import {prepareChessIds,type PreparedChessIds} from '@/features/profile/chessIds';
import {splitDisplayName} from '@/features/profile/usernames';
import {useUsernameStatus} from '@/features/profile/useUsernameStatus';
import {useFormValidation} from '@/hooks/useFormValidation';
import {birthInformationError} from '@/features/profile/onboarding';
import {supabase} from '@/lib/supabase/client';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import type {Profile} from '@/features/profile/profileTypes';

export function ProfileSetupScreen(){const profile=useLoadedProfile();return profile?<Completion profile={profile}/>:null;}
function Completion({profile}:{profile:Profile}){
 const navigation=useNavigation();const {signOut}=useAuth();const {updateSettings}=useProfile();
 // Keep the set of missing steps stable throughout this mounted completion attempt.
 const [steps]=useState(()=>[...(!profile.username||!profile.displayName?['name']:[]),...(!profile.onboarding?.birthComplete?['birth']:[]),...(!profile.onboarding?.ecfComplete?['chess']:[])]);
 const [index,setIndex]=useState(0);const step=steps[index];
 const [identity,setIdentity]=useState<IdentityValues>({username:profile.username,...splitDisplayName(profile.displayName)});
 const validation=useFormValidation(identityFieldErrors(identity));const usernameStatus=useUsernameStatus(identity.username,profile.username);
 const [birthDate,setBirthDate]=useState('');
 const [ids,setIds]=useState({ecfCode:profile.ecfCode??'',fideId:profile.fideId??''});
 const [checked,setChecked]=useState<Extract<PreparedChessIds,{ok:true}>|null>(null);
 const [idErrors,setIdErrors]=useState({ecfCode:null as string|null,fideId:null as string|null});
 const submitting=useRef(false);
 const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
 async function next(){
  if(submitting.current)return;setError(null);
  if(step==='name'&&!validation.validate())return;
  if(step==='name'&&usernameStatus.state==='taken')return setError('That username is taken. Try another.');
  if(step==='birth'){const problem=birthInformationError(birthDate);if(problem)return setError(problem);}
  if(index<steps.length-1){setIndex(index+1);return;}
  submitting.current=true;setBusy(true);
  try{
   if(steps.includes('chess')&&!checked){
    if(!ids.ecfCode.trim()){setIdErrors({ecfCode:'Enter your ECF rating code.',fideId:null});return;}
    const result=await prepareChessIds(ids);if(!result.ok){setIdErrors(result.errors);return;}
    setChecked(result);return;
   }
   if(steps.includes('birth')){
    const result=await supabase.rpc('set_my_birth_date',{p_birth_date:birthDate,p_expected_user:profile.id});
    if(result.error)throw result.error;
   }
   const result=await updateSettings({...(steps.includes('name')?{username:identity.username,displayName:[identity.firstName,identity.lastName].filter(Boolean).join(' ')}:{}),
    ...(checked?{ecfCode:checked.ecfCode,fideId:checked.fideId}:{})});
   if(!result.ok)setError(result.message);
  }catch(failure){setError(getErrorMessage(failure,'We couldn’t save your required information. Please try again.'));}
  finally{submitting.current=false;setBusy(false);}
 }
 return <FocusedScreen header={<ScreenHeader backLabel={index?'Back':'Sign out'} onBack={()=>index?setIndex(index-1):void signOut()}/>} actions={<>
  <Button label={busy?'Saving…':index<steps.length-1?'Continue':step==='chess'&&!checked?'Look up ECF':'Finish'} onPress={next} disabled={busy}/>
  <Button variant="ghost" label="Help and support" onPress={()=>navigation.navigate('Help')}/>
  <Button variant="ghost" label="Privacy information" onPress={()=>navigation.navigate('PrivacySettings')}/>
  <Button variant="ghost" label="Account options" onPress={()=>navigation.navigate('AccountSettings')}/>
  {index>0&&<Button variant="ghost" label="Sign out" onPress={()=>void signOut()}/>}
 </>}>
  <Text variant="eyebrow" tone="copper">STEP {index+1} OF {steps.length}</Text>
  <Text variant="screenTitle">Complete your profile</Text>
  <Text variant="body" tone="muted">We only need the information missing from your account. Your games and club memberships stay with your account.</Text>
  <LegalLinks/>
  {step==='name'&&<IdentityFields values={identity} onChange={changes=>setIdentity(current=>({...current,...changes}))} validation={validation} usernameStatus={usernameStatus} editable={!busy}/>}
  {step==='birth'&&<>
   <Text variant="body">Your date of birth is required to protect junior players. These details stay private. Corrections need review.</Text>
   <BirthDateField value={birthDate} onChange={setBirthDate} disabled={busy}/>
  </>}
  {step==='chess'&&<>
   <Text variant="body">An ECF rating code is required. FIDE ID is optional. The ECF lookup finds a chess record; it does not verify account ownership.</Text>
   <ChessIdFields values={ids} onChange={changes=>{setIds(current=>({...current,...changes}));setChecked(null);setIdErrors({ecfCode:null,fideId:null});}} errors={idErrors} editable={!busy}/>
   {checked&&<Text variant="body">ECF record: {(checked.checks.ecfCode?.status==='valid'?checked.checks.ecfCode.name:null)??checked.ecfCode}. Check this is the record you intended before finishing.</Text>}
  </>}
  {error&&<Text variant="detail" tone="loss" accessibilityRole="alert">{error}</Text>}
 </FocusedScreen>;
}
