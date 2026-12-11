import {useCallback,useRef,useState} from 'react';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {SettingsPage} from '../components/SettingsPage';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listBlocks,setBlock} from '@/features/moderation/safetyRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
export function BlockedAccountsScreen(){
 const load=useCallback((signal?:AbortSignal)=>listBlocks(signal),[]);const {state,reload,reloadAfterMutation}=useFocusedData(load,'Couldn’t load blocked accounts.',0);
 const pending=useRef(false);const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function unblock(username:string){if(pending.current)return;pending.current=true;setBusy(true);setError(null);try{await setBlock({username},false);await reloadAfterMutation();}catch(e){setError(getErrorMessage(e,'Couldn’t unblock this account.'));}finally{pending.current=false;setBusy(false);}}
 return <SettingsPage title="Blocked accounts" intro="Blocking hides each other from player search and prevents access to each other’s shared games. Club administration, fixtures and team records remain available where needed to run the club. Report unsafe conduct separately so OTB can investigate.">
  {(state.status==='loading'||state.status==='ready'&&state.refreshing)&&<LoadingState variant="detail"/>}
  {(state.status==='error'||state.status==='ready'&&state.refreshError)&&<ErrorState state={state} onRetry={reload}/>}
  {state.status==='ready'&&!state.refreshing&&!state.refreshError&&<>
   {!state.data.length&&<Text>No blocked accounts.</Text>}
   {state.data.map(account=><Button key={account.username} label={`Unblock @${account.username}`} variant="secondary" disabled={busy} onPress={()=>void unblock(account.username)}/>)}
  </>}
  {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
 </SettingsPage>;
}
