import {useCallback,useState} from 'react';
import {ScrollView,View} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Text} from '@/components/ui/Text';
import {CheckboxRow} from '@/components/ui/CheckboxRow';
import {Button} from '@/components/ui/Button';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useFocusedData} from '@/hooks/useFocusedData';
import {listClubs} from '@/features/club/clubRepository';
import type {ClubSummary} from '@/features/club/clubApiTypes';
import {getReportingAccess,saveReportingAccess} from './sharingRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
export function ReportingAccessSheet({gameId,onClose}:{gameId:string;onClose:()=>void}){
 const load=useCallback(async(signal?:AbortSignal)=>{const [ids,clubs]=await Promise.all([getReportingAccess(gameId,signal),listClubs(signal)]);return {ids,clubs};},[gameId]);const {state,reload}=useFocusedData(load,'Couldn’t check club reporting access.');
 return <BottomSheet visible title="Club reporting access" onClose={onClose}>{state.status==='loading'&&<LoadingState inset={false} variant="actions"/>}{state.status==='error'&&<ErrorState state={state} onRetry={reload} local/>}{state.status==='ready'&&<AccessForm {...state.data} gameId={gameId} onClose={onClose}/>}</BottomSheet>;
}
function AccessForm({ids,clubs,gameId,onClose}:{ids:string[];clubs:ClubSummary[];gameId:string;onClose:()=>void}){
 const [selected,setSelected]=useState(ids),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
 return <View style={{gap:12,flexShrink:1}}><Text tone="secondary">Allow current administrators of these clubs to view the full moves, player names and chess identifiers for match reporting. This is separate from sharing. No scoresheets or private notes are included.</Text>
 <ScrollView style={{maxHeight:260}}>{clubs.filter(c=>c.status==='approved').map(c=><CheckboxRow key={c.id} label={c.name} checked={selected.includes(c.id)} disabled={busy} onPress={()=>setSelected(s=>s.includes(c.id)?s.filter(id=>id!==c.id):[...s,c.id])}/>)}</ScrollView>
 <Text tone="muted">Clear all clubs to remove reporting access.</Text>{error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
 <Button label={busy?'Saving…':'Save reporting access'} disabled={busy} onPress={async()=>{if(busy)return;setBusy(true);try{await saveReportingAccess(gameId,selected);onClose();}catch(e){setError(getErrorMessage(e,'Couldn’t save reporting access.'));}finally{setBusy(false);}}}/><Button label="Cancel" variant="ghost" disabled={busy} onPress={onClose}/></View>;
}
