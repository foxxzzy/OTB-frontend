import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback } from 'react';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Pressable, View, useWindowDimensions } from 'react-native';
import type { ManagementTabParamList } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Chevron } from '@/components/ui/Chevron';
import { CalendarIcon, ClubIcon, ClockIcon, EventsIcon, MoreIcon, type IconComponent } from '@/components/ui/icons';
import { getClub, getClubForManagement } from '@/features/club/clubRepository';
import { listFixtures } from '@/features/club/fixtureRepository';
import { canManageClub } from '@/features/club/workspaceState';
import { useFocusedData } from '@/hooks/useFocusedData';
import { useTheme, layout } from '@/styles';
import { ManagementHeader } from './ManagementHeader';
import { useManagedClub } from './ClubManagementContext';
import { managementMetrics } from './managementMetrics';
import {useCurrentTime} from '@/hooks/useCurrentTime';

export function ManagementHome() {
  const now=useCurrentTime();
  const { club } = useManagedClub();
  const navigation = useNavigation<NavigationProp<ManagementTabParamList>>();
  const {colors} = useTheme();
  const {width,fontScale} = useWindowDimensions();
  const load = useCallback(async(signal?:AbortSignal)=>{
    const [overview,fixtures] = await Promise.all([(canManageClub(club)?getClubForManagement:getClub)(club.id,signal),listFixtures(club.id,signal)]);
    return {overview,fixtures};
  },[club.id,club.role,club.status]);
  const {state,reload} = useFocusedData(load,'Couldn’t load the club overview.',30_000);
  const data = state.status==='ready' && !state.refreshing && !state.refreshError ? state.data : null;
  const admin = !!data && canManageClub(data.overview.club);
  const metrics = data ? managementMetrics(data.overview,data.fixtures,now) : null;
  const openFixtures = (filter:'upcoming'|'pending') => navigation.navigate('ManagementFixtures',{screen:'ClubFixtures',params:{clubId:club.id,filter}});
  const openExpiry = () => navigation.navigate('ManagementMembers',{screen:'ClubMemberships',params:{clubId:club.id,window:'three-months'}});
  const openMembers = () => navigation.navigate('ManagementMembers',{screen:'Members',params:{clubId:club.id,panel:'members'}});
  const narrow = width<430 || fontScale>1.15;
  const card = (title:string, value:number|null, detail:string, Icon:IconComponent, color:string, onPress:()=>void) =>
    <Pressable key={title} accessibilityRole="button" accessibilityLabel={`${title}, ${value ?? 'unavailable'}, ${detail}`} onPress={onPress} style={({pressed})=>({
      width:narrow?'100%':'48%',flexGrow:1,borderWidth:1,borderColor:colors.hairline,borderRadius:18,padding:18,gap:10,
      backgroundColor:pressed?colors.chip:colors.surface,
    })}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <View style={{padding:10,borderRadius:12,backgroundColor:colors.chip}}><Icon color={color} size={26}/></View>
        <Chevron/>
      </View>
      <Text variant="rowTitle" style={{flexShrink:1}}>{title}</Text>
      <Text variant="screenTitle" color={color===colors.warning?colors.warningText:color===colors.loss?colors.lossText:color}>{value ?? '—'}</Text>
      <Text tone="secondary" style={{flexShrink:1}}>{value===null?'Count unavailable':detail}</Text>
    </Pressable>;
  const attention = (id:string, label:string, onPress:()=>void, color=colors.warning, detail?:string) => <Pressable key={id} accessibilityRole="button" onPress={onPress}
    style={({pressed})=>({padding:18,gap:8,borderWidth:1,borderColor:colors.hairline,borderLeftWidth:4,borderLeftColor:color,borderRadius:14,backgroundColor:pressed?colors.chip:colors.surface,minHeight:60})}>
    <Text variant="bodyStrong">{label}</Text>{detail && <Text tone="secondary">{detail}</Text>}<Text variant="caption" tone="accent">View details  ›</Text>
  </Pressable>;
  const hasAttention = !!metrics && (metrics.pending.length>0 || metrics.incomplete.length>0 || metrics.drafts.length>0 || admin && (metrics.expiring.length>0 || metrics.expired.length>0 || data!.overview.members.some(m=>m.status==='pending')));
  return <Screen header={<View/>} onRefresh={()=>{void reload();}}>
    <ManagementHeader/>
    <View style={{paddingHorizontal:layout.screenGutter,gap:18,paddingTop:8}}>
      {(state.status==='loading' || state.status==='ready' && state.refreshing) && <LoadingState inset={false} variant="dashboard"/>}
      {(state.status==='error' || state.status==='ready' && state.refreshError) && <ErrorState title="Couldn’t load overview" state={state} onRetry={reload}/>}
      {metrics && data && <>
        <Text variant="pageTitle">Overview</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
          {card('Fixtures',metrics.upcoming.length,'Upcoming matches',CalendarIcon,colors.accent,()=>openFixtures('upcoming'))}
          {card('Confirmations',metrics.pendingPlayers,'Players yet to confirm',ClockIcon,colors.warning,()=>openFixtures('pending'))}
          {card('Members',metrics.members.length,'Approved members',ClubIcon,colors.win,openMembers)}
          {admin && card('ECF renewals',metrics.expiring.length,'Due within 3 months',ClubIcon,colors.loss,openExpiry)}
        </View>
        {admin && metrics.unknownExpiry>0 && <Text variant="caption" tone="muted">{metrics.unknownExpiry} members have no available ECF expiry date. They aren’t included in the renewal count.</Text>}
        {admin && metrics.staleExpiry>0 && <Text variant="caption" tone="warning">ECF information for {metrics.staleExpiry} members needs a fresh check. The renewal count uses cached dates.</Text>}
        <Text variant="pageTitle">Needs attention</Text>
        {!hasAttention && <Text tone="secondary">{metrics.pendingPlayers===null?'Fixture confirmation totals aren’t available yet.':'Nothing needs your attention right now.'}</Text>}
        {metrics.pending.map(f=>attention(`confirmation:${f.id}`,`${f.teamSummary!.awaiting} player${f.teamSummary!.awaiting===1?'':'s'} to confirm`,
          ()=>navigation.navigate('ManagementFixtures',{screen:'Fixture',params:{fixtureId:f.id,pending:true}}),colors.warning,`${f.teamName} vs ${f.opponent}`))}
        {metrics.incomplete.filter(f=>!metrics.pending.some(p=>p.id===f.id)).map(f=>attention(`lineup:${f.id}`,`Lineup incomplete · ${f.teamName}`,
          ()=>navigation.navigate('ManagementFixtures',{screen:'FixtureLineup',params:{fixtureId:f.id}}),colors.loss,`${f.opponent} · ${f.readiness?.reasons[0] ?? 'Review the lineup.'}`))}
        {metrics.drafts.map(f=>attention(`draft:${f.id}`,`Draft fixture · ${f.teamName}`,
          ()=>navigation.navigate('ManagementFixtures',{screen:'Fixture',params:{fixtureId:f.id,manage:true}}),colors.accent,f.opponent))}
        {admin && metrics.expiring.length>0 && attention('ecf-renewals',`${metrics.expiring.length} ECF renewals due`,openExpiry,colors.loss,'Within 3 months')}
        {admin && metrics.expired.length>0 && attention('ecf-expired',`${metrics.expired.length} ECF memberships have expired`,()=>navigation.navigate('ManagementMembers',{screen:'ClubMemberships',params:{clubId:club.id,window:undefined}}),colors.loss)}
        {admin && data.overview.members.some(m=>m.status==='pending') && attention('join-requests','Club join requests need review',()=>navigation.navigate('ManagementMembers',{screen:'Members',params:{clubId:club.id,panel:'requests'}}))}
        <Text variant="pageTitle">Quick actions</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
          {[
            {label:'Fixtures',Icon:CalendarIcon,onPress:()=>navigation.navigate('ManagementFixtures',{screen:'ClubFixtures',params:{clubId:club.id,filter:undefined}})},
            {label:'Members',Icon:ClubIcon,onPress:openMembers},
            ...(admin?[{label:'Post event',Icon:EventsIcon,onPress:()=>navigation.navigate('ManagementEvents',{screen:'ClubEvents',params:{clubId:club.id,create:true}})}]:[]),
            {label:'More',Icon:MoreIcon,onPress:()=>navigation.navigate('ManagementMore',{screen:'ClubManagementTools'})},
          ].map(({label,Icon,onPress})=><Pressable key={label} accessibilityRole="button" onPress={onPress} style={({pressed})=>({width:narrow?'100%':'48%',flexGrow:1,padding:16,minHeight:60,borderRadius:14,borderWidth:1,borderColor:colors.hairline,backgroundColor:pressed?colors.chip:colors.surface,flexDirection:'row',alignItems:'center',gap:12})}><Icon color={colors.accent} size={24}/><Text variant="bodyStrong" style={{flex:1}}>{label}</Text></Pressable>)}
        </View>
      </>}
    </View>
  </Screen>;
}
