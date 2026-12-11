import {setBlock} from './safetyRepository';
import {Button} from '@/components/ui/Button';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {useNavigation} from '@react-navigation/native';
import {useState} from 'react';
import {IconButton} from '@/components/ui/IconButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {ReportSheet} from './ReportSheet';
import type {ReportTarget} from './reporting';
export function ContentReportAction({target}:{target:Exclude<ReportTarget,{type:'account'}>}){
 const navigation=useNavigation();const [busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 async function block(){if(busy||target.type!=='share')return;setBusy(true);setError(null);try{await setBlock({shareId:target.targetId,clubId:target.clubId},true);setStage(null);if(navigation.canGoBack())navigation.goBack();}catch(e){setError(getErrorMessage(e,'Couldn’t block this account.'));}finally{setBusy(false);}}
 const [stage,setStage]=useState<'menu'|'report'|null>(null);
 return <>
  <IconButton accessibilityLabel="Content options" onPress={()=>setStage('menu')}><Text style={{fontSize:22}}>···</Text></IconButton>
  {stage==='menu'&&<BottomSheet visible title="Content options" onClose={()=>setStage(null)}><NavigationRow label="Report" onPress={()=>setStage('report')}/>{target.type==='share'&&<><Text>Block this author to hide player search and shared games in both directions. Their identity stays private.</Text><Button label={busy?'Blocking…':'Block author'} disabled={busy} onPress={()=>void block()}/></>}{error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}</BottomSheet>}
  {stage==='report'&&<ReportSheet target={target} onClose={()=>setStage(null)}/>}
 </>;
}
