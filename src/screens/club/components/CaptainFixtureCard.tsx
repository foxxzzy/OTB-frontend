import {useNavigation} from '@react-navigation/native';
import {Pressable,View} from 'react-native';
import {CalendarBadge} from '@/components/ui/CalendarBadge';
import {Text} from '@/components/ui/Text';
import type {LeagueFixture} from '@/features/club/fixtureTypes';
import {captainFixtureStatus,isActiveUpcomingFixture} from '@/features/club/fixtureWorkflow';
import {formatEventBadge,formatEventDates,formatStartTime} from '@/features/tournaments/formatTournament';
import {useTheme} from '@/styles';

/** One whole-card target, with the next action shown as part of its content. */
export function CaptainFixtureCard({fixture:f}:{fixture:LeagueFixture}) {
  const navigation=useNavigation();const {colors}=useTheme();
  const status=isActiveUpcomingFixture(f)?f.captainStatus ?? captainFixtureStatus(f):captainFixtureStatus(f);
  const color=status.tone==='ready'?colors.win:status.tone==='waiting'?colors.warning:status.tone==='action'?colors.loss:colors.muted;
  const badge=formatEventBadge(f.starts_at ?? `${f.fixture_date}T12:00:00Z`,f.timezone);
  const when=f.starts_at?`${formatEventDates(f.starts_at,null,f.timezone)} ${formatStartTime(f.starts_at,f.timezone)}`:f.fixture_date;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${f.clubName}. ${f.teamName} vs ${f.opponent}. ${when}. ${f.is_home?'Home':'Away'}. ${f.venue ?? ''}. ${status.label}. ${status.reason}`}
    onPress={()=>navigation.navigate('Fixture',{fixtureId:f.id,manage:true})}
    style={({pressed})=>({padding:16,gap:12,borderRadius:16,borderWidth:1,borderColor:colors.hairline,backgroundColor:pressed?colors.chip:colors.surface})}>
    <View style={{flexDirection:'row',gap:12,alignItems:'flex-start'}}>
      <CalendarBadge {...badge} filled/>
      <View style={{flex:1,minWidth:0,gap:5}}>
        <Text variant="sectionLabel" tone="accent">{f.clubName}</Text>
        <Text variant="rowTitle">{f.teamName} vs {f.opponent}</Text>
        <Text variant="caption" tone="secondary">{f.is_home?'Home':'Away'}{f.starts_at?` · ${formatStartTime(f.starts_at,f.timezone)}`:''}{f.venue?` · ${f.venue}`:''}</Text>
        {f.competition && <Text variant="caption" tone="muted">{f.competition}</Text>}
      </View>
    </View>
    <View style={{borderLeftWidth:3,borderLeftColor:color,paddingLeft:10,gap:5}}>
      <Text variant="bodyStrong">{status.label}</Text>
      {f.expected_boards && <Text variant="caption" tone="secondary">{f.readiness?.confirmedBoards ?? 0} of {f.expected_boards} boards confirmed</Text>}
      {!!status.reason && <Text tone="secondary">{status.reason}</Text>}
    </View>
    {status.tone!=='muted' && <Text variant="bodyStrong" tone="accent">{status.action}  ›</Text>}
  </Pressable>;
}
