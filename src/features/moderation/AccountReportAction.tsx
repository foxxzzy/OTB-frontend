import {useState} from 'react';
import {IconButton} from '@/components/ui/IconButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {ReportSheet} from './ReportSheet';
/** Only mount alongside an account already legitimately returned by a directory. */
export function AccountReportAction({accountId,clubId,username}:{accountId?:string;clubId?:string;username?:string}){
 const [stage,setStage]=useState<'menu'|'report'|null>(null);
 return <>
  <IconButton accessibilityLabel="Member options" onPress={()=>setStage('menu')}><Text style={{fontSize:22}}>···</Text></IconButton>
  {stage==='menu'&&<BottomSheet visible title="Member options" onClose={()=>setStage(null)}><NavigationRow label="Report name or username" onPress={()=>setStage('report')}/></BottomSheet>}
  {stage==='report'&&<ReportSheet target={{type:'account',...(accountId?{targetId:accountId,clubId}:{targetUsername:username})}} onClose={()=>setStage(null)}/>}
 </>;
}
