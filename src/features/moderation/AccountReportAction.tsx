import {setBlock} from './safetyRepository';
import {Button} from '@/components/ui/Button';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {useState} from 'react';
import {IconButton} from '@/components/ui/IconButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {ReportSheet} from './ReportSheet';
/** Only mount alongside an account already legitimately returned by a directory. */
export function AccountReportAction({accountId,clubId,username}:{accountId?:string;clubId?:string;username?:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function block(){if(busy)return;setBusy(true);setError(null);try{await setBlock(accountId?{accountId,clubId}:{username:username!},true);setStage(null);}catch(e){setError(getErrorMessage(e,'Couldn’t block this account.'));}finally{setBusy(false);}}
 const [stage,setStage]=useState<'menu'|'report'|null>(null);
 return <>
  <IconButton accessibilityLabel="Member options" onPress={()=>setStage('menu')}><Text style={{fontSize:22}}>···</Text></IconButton>
  {stage==='menu'&&<BottomSheet visible title="Member options" onClose={()=>setStage(null)}><NavigationRow label="Report name or username" onPress={()=>setStage('report')}/><Text>Blocking hides player search and shared games in both directions. Club rosters and fixture duties remain visible where needed.</Text><Button label={busy?'Blocking…':'Block account'} disabled={busy||!username&&!clubId} onPress={()=>void block()}/>{error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}</BottomSheet>}
  {stage==='report'&&<ReportSheet target={{type:'account',...(accountId?{targetId:accountId,clubId}:{targetUsername:username})}} onClose={()=>setStage(null)}/>}
 </>;
}
