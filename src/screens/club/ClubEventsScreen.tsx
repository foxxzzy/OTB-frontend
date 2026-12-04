import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useEffect,useState,type ReactNode} from 'react';
import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {Text} from '@/components/ui/Text';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getClub} from '@/features/club/clubRepository';
import {isUpcomingClubEvent} from '@/features/club/clubEventDates';
import {useCurrentTime} from '@/hooks/useCurrentTime';
import {TournamentListItem} from '@/features/tournaments/components/TournamentListItem';
import {listMyPlans,setMyPlan,toTournament} from '@/features/tournaments/tournamentRepository';
import {NO_PLAN,type TournamentPlan} from '@/features/tournaments/tournamentTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {canManageClub} from '@/features/club/workspaceState';
export function ClubEventsScreen({route,header}:Pick<RootScreenProps<'ClubEvents'>,'route'> & {header?:ReactNode}) {
  const now=useCurrentTime();
  const navigation=useNavigation();const {mode}=useWorkspace();const toast=useToast();
  const load=useCallback((signal?:AbortSignal)=>getClub(route.params.clubId,signal),[route.params.clubId]);
  const loadPlans=useCallback((signal?:AbortSignal)=>mode==='user'?listMyPlans(signal):Promise.resolve(new Map<string,TournamentPlan>()),[mode]);
  const {state,reload}=useFocusedData(load,'Couldn’t load club events.');
  const plans=useFocusedData(loadPlans,'Couldn’t load your saved events.');
  const [busy,setBusy]=useState(false),[history,setHistory]=useState(false);
  const data=state.status==='ready'?state.data:null;
  const canManage=mode==='club' && !!data && canManageClub(data.club);
  useEffect(()=>{
    if(route.params.create && canManage){navigation.setParams({create:undefined});navigation.navigate('ClubEventEdit',{clubId:route.params.clubId});}
  },[route.params.create,route.params.clubId,canManage,navigation]);
  const upcoming=data?.events.filter(event=>isUpcomingClubEvent(event,new Date(now))).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at)) ?? [];
  const previous=data?.events.filter(e=>!isUpcomingClubEvent(e,new Date(now))).sort((a,b)=>Date.parse(b.starts_at)-Date.parse(a.starts_at)) ?? [];
  return <Screen header={header ?? <ScreenHeader/>} onRefresh={()=>{void reload();void plans.reload();}}>
    <View style={{paddingHorizontal:layout.screenGutter,paddingTop:12,gap:14}}>
      <Text variant="screenTitle">Club events</Text>
      {canManage && <Button label="Post event" onPress={()=>navigation.navigate('ClubEventEdit',{clubId:route.params.clubId})}/>}
      {plans.state.status==='error' && <ErrorState state={plans.state} onRetry={plans.reload}/>}
      {state.status==='error' && <ErrorState title="Couldn’t load events" state={state} onRetry={reload}/>}
      {data && !upcoming.length && <EmptyState title="No upcoming events" message="Your club’s next meetings and tournaments will appear here."/>}
    </View>
    {state.status==='loading' && <View style={{marginTop:12}}><LoadingState variant="events" itemGap={22}/></View>}
    {[...upcoming,...(history?previous:[])].map(event=><View key={event.id} style={{marginTop:12}}>
      <TournamentListItem tournament={toTournament(event)} badges={[event.occurrence_skipped?'Skipped':event.series_suspended?'Series paused or ended':event.club_status==='cancelled'?'Cancelled':event.club_visibility==='members'?'Members only':'Public']}
        plan={plans.state.status==='ready'?plans.state.data.get(event.id):undefined} saving={busy} onSave={mode==='user' && plans.state.status==='ready' && !plans.state.refreshError?async()=>{
          if(busy || plans.state.status!=='ready')return;const previousPlan=plans.state.data.get(event.id) ?? NO_PLAN;setBusy(true);
          try{await setMyPlan(event.id,{...previousPlan,saved:!previousPlan.saved});await plans.reload();}
          catch(error){toast(getErrorMessage(error,'Couldn’t save this event.'));}finally{setBusy(false);}
        }:undefined} onPress={()=>navigation.navigate('Tournament',{tournamentId:event.id})}/>
    </View>)}
    {!!previous.length && <View style={{padding:layout.screenGutter}}><Button label={history?'Hide event history':'View past & cancelled events'} variant="link" multiline onPress={()=>setHistory(!history)}/></View>}
  </Screen>;
}
