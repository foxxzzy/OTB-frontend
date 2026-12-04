import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState,useRef} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {BackButton} from '@/components/layout/BackButton';
import {Button} from '@/components/ui/Button';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {DateField} from '@/components/ui/DateField';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {EmptyState} from '@/components/ui/EmptyState';
import {getClubEventSeries,manageClubEventSeries} from '@/features/club/clubRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {OccurrenceSkipAction} from './components/OccurrenceSkipAction';

export function ClubEventSeriesScreen({route}:RootScreenProps<'ClubEventSeries'>) {
 const {seriesId}=route.params;const pending=useRef(false);
 const load=useCallback((signal?:AbortSignal)=>getClubEventSeries(seriesId,signal),[seriesId]);
 const {state,reload}=useFocusedData(load,'Couldn’t load recurring events.');
 const [date,setDate]=useState(''),[showSkipped,setShowSkipped]=useState(false),[panel,setPanel]=useState<'pause'|'resume'|'end'|null>(null);
 const [until,setUntil]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const data=state.status==='ready'?state.data:null;
 const name=data?.series.template && typeof data.series.template==='object' && !Array.isArray(data.series.template)?String(data.series.template.name ?? 'Recurring event'):'Recurring event';
 return <Screen header={<ScreenHeader/>} onRefresh={()=>{void reload();}}>
  <View style={{padding:layout.screenGutter,gap:16}}>
   <Text variant="screenTitle">{name}</Text>
   {state.status==='loading' && <LoadingState inset={false} variant="detail"/>}
   {state.status==='error' && <ErrorState title="Series unavailable" state={state} onRetry={reload}/>}
   {data && <>
    <Text tone="secondary">Every {new Date(`${data.series.anchor_local.slice(0,10)}T12:00:00Z`).toLocaleDateString('en-GB',{weekday:'long',timeZone:'Europe/London'})} · {data.series.anchor_local.slice(11,16)} UK time</Text>
    <Text variant="bodyStrong">Series: {data.series.status==='active'?'Active':data.series.status==='paused'?'Paused':'Ended'}</Text>
    {data.series.ends_on && <Text tone="secondary">Last date: {data.series.ends_on}</Text>}
    <Text variant="sectionLabel">One date</Text>
    <Text tone="secondary">Choose any future weekly date, including one beyond the dates currently listed.</Text>
    <DateField label="Scheduled date" value={date} onChange={setDate}/>
    {!!date && <OccurrenceSkipAction key={date} seriesId={seriesId} date={date} onSaved={()=>{void reload();}}/>}
    <Button label={`${showSkipped?'Hide':'View'} skipped dates (${data.exceptions.length})`} variant="link" onPress={()=>setShowSkipped(!showSkipped)}/>
    {showSkipped && (!data.exceptions.length?<Text tone="muted">No dates skipped.</Text>:data.exceptions.map(x=><View key={x.original_local} style={{gap:8}}>
      <Text variant="bodyStrong">{new Date(`${x.original_local.slice(0,10)}T12:00:00Z`).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'})}</Text>
      <OccurrenceSkipAction seriesId={seriesId} date={x.original_local.slice(0,10)} skipped onSaved={()=>{void reload();}}/>
    </View>))}
    {data.series.status!=='ended' && <><Text variant="sectionLabel">Whole series</Text>
      <Button label={data.series.status==='paused'?'Resume series':'Pause series'} variant="secondary" onPress={()=>{setError('');setUntil('');setPanel(data.series.status==='paused'?'resume':'pause');}}/>
      <Button label="End series" variant="link" onPress={()=>{setError('');setUntil('');setPanel('end');}}/>
    </>}
   </>}
  </View>
  {panel && <BottomSheet visible title={panel==='pause'?'Pause series':panel==='resume'?'Resume series':'End series'} onClose={()=>{if(!busy)setPanel(null);}} headerLeading={<BackButton onPress={()=>{if(!busy)setPanel(null);}}/>}>
   <View style={{gap:16,paddingTop:12}}>
    <Text>{panel==='pause'?'Upcoming dates in the pause period will be hidden and their attendance cleared. Skipped dates stay skipped.':panel==='resume'?'Future dates will return. Skipped and individually cancelled dates stay excluded. Members must reconfirm attendance.':'Dates after your chosen last date will be excluded. Earlier events and their history are kept.'}</Text>
    {panel!=='resume' && <DateField required={panel==='end'} error={error && !until && panel==='end'?error:undefined} label={panel==='pause'?'Resume on (optional)':'Last scheduled date'} value={until} onChange={setUntil} disabled={busy} clearable={panel==='pause'}/>}
    {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
    <Button label={busy?'Updating…':panel==='pause'?'Pause series':panel==='resume'?'Resume series':'End series'} disabled={busy} onPress={async()=>{
      if(pending.current)return;if(panel==='end' && !until){setError('Choose the last scheduled date.');return;}
      pending.current=true;setBusy(true);setError('');try{await manageClubEventSeries(seriesId,panel,until || null);setPanel(null);await reload();}catch(e){setError(getErrorMessage(e,'Couldn’t update this series.'));}finally{pending.current=false;setBusy(false);}
    }}/>
   </View>
  </BottomSheet>}
 </Screen>;
}
