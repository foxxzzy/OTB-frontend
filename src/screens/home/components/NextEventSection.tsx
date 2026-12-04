import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import { useNavigation } from '@react-navigation/native';
import { useEffect,type ReactNode } from 'react';
import {useCurrentTime} from '@/hooks/useCurrentTime';
import { View } from 'react-native';
import {CalendarIcon} from '@/components/ui/icons';

import { SectionHeader } from '@/components/layout/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import type { LeagueFixture } from '@/features/club/fixtureTypes';
import { listMyClubTournaments, listMyPlannedTournaments, mergeUpcomingTournaments } from '@/features/tournaments/tournamentRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { upcomingItems } from '../upcomingItems';
import { UpcomingListItem } from './UpcomingListItem';
import { layout,useTheme } from '@/styles';

export function NextEventSection({ fixtures = [],refreshVersion=0,children }: { fixtures?: LeagueFixture[];refreshVersion?:number;children?:ReactNode } = {}) {
  const navigation = useNavigation();
  const {colors}=useTheme();
  const clubs=useFocusedData(listMyClubTournaments,'Couldn’t load club events.',30_000);
  const plans=useFocusedData(listMyPlannedTournaments,'Couldn’t load your saved events.',30_000);
  const reload=()=>Promise.all([clubs.reload(),plans.reload()]);
  useEffect(()=>{if(refreshVersion>0)void reload();},[refreshVersion,clubs.reload,plans.reload]);
  const now=useCurrentTime();
  const items = upcomingItems(fixtures, mergeUpcomingTournaments(clubs.state.status==='ready'?clubs.state.data:[],plans.state.status==='ready'?plans.state.data:[]), now);

  const more = items.length - 3;
  return <View style={{ marginTop: 28 }}>
    <SectionHeader title="Upcoming" action={{label:'View calendar',onPress:()=>navigation.navigate('Upcoming')}} inset style={{ paddingBottom: 10 }} />
    {children}
    {!items.length && (clubs.state.status==='loading' || plans.state.status==='loading') && <LoadingState variant="upcoming" label="Loading upcoming events" count={1} style={{paddingHorizontal:layout.screenGutter}}/>}
    {clubs.state.status==='ready' && plans.state.status==='ready' && !items.length && !children && <View
      style={{marginHorizontal:layout.screenGutter,padding:16,borderRadius:16,borderWidth:1,borderColor:colors.hairline,backgroundColor:colors.surface,flexDirection:'row',gap:12,alignItems:'center'}}>
      <CalendarIcon color={colors.accent} size={26}/>
      <View style={{flex:1,minWidth:0,gap:5}}><Text variant="bodyStrong">Nothing scheduled yet</Text><Text variant="caption" tone="muted">Your next event or fixture will appear here.</Text></View>
    </View>}
    {items.slice(0, 3).map(item => <UpcomingListItem key={item.key} item={item} />)}
    {more > 0 && <View style={{ paddingHorizontal: layout.screenGutter }}>
      <Button label={`${more} more upcoming`} variant="link" onPress={() => navigation.navigate('Upcoming')} />
    </View>}
    {[clubs,plans].map((request,index)=>request.state.status==='error'?<ErrorState key={index} state={request.state} onRetry={request.reload}/>:null)}
  </View>;
}
