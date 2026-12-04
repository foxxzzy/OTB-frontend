import {useState} from 'react';
import {IconButton} from '@/components/ui/IconButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {ReportSheet} from './ReportSheet';
import type {ReportTarget} from './reporting';
export function ContentReportAction({target}:{target:Exclude<ReportTarget,{type:'account'}>}){
 const [stage,setStage]=useState<'menu'|'report'|null>(null);
 return <>
  <IconButton accessibilityLabel="Content options" onPress={()=>setStage('menu')}><Text style={{fontSize:22}}>···</Text></IconButton>
  {stage==='menu'&&<BottomSheet visible title="Content options" onClose={()=>setStage(null)}><NavigationRow label="Report" onPress={()=>setStage('report')}/></BottomSheet>}
  {stage==='report'&&<ReportSheet target={target} onClose={()=>setStage(null)}/>}
 </>;
}
