import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import {useNavigation} from '@react-navigation/native';
import {Pressable,View} from 'react-native';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {ClubIcon} from '@/components/ui/icons';
import {listCaptainResponsibilities} from '@/features/club/fixtureRepository';
import {captainSummary} from '@/features/club/captainSummary';
import {useFocusedData} from '@/hooks/useFocusedData';
import {layout,useTheme} from '@/styles';
import {useCurrentTime} from '@/hooks/useCurrentTime';

export function CaptainResponsibilities() {
  const now=useCurrentTime();
  const navigation=useNavigation();const {colors}=useTheme();
  const {state,reload}=useFocusedData(listCaptainResponsibilities,'Couldn’t load captain responsibilities.',30_000);
  if(state.status==='loading')return <LoadingState variant="card" label="Loading team responsibilities" count={1} style={{paddingHorizontal:layout.screenGutter,marginTop:18}}/>;
  if(state.status==='error')return <ErrorState state={state} onRetry={reload}/>;
  if(state.status!=='ready' || !state.data.teams.length)return null;
  const teams=state.data.teams.length;
  const summary=captainSummary(state.data.fixtures,now);
  const color=summary.tone==='action'?colors.loss:summary.tone==='waiting'?colors.warning:summary.tone==='ready'?colors.win:colors.muted;
  return <View style={{paddingHorizontal:layout.screenGutter,marginTop:18}}>
    <Pressable testID="captain-responsibilities" accessibilityRole="button" onPress={()=>navigation.navigate('Captain')} style={({pressed})=>({padding:summary.tone==='neutral'?12:16,borderRadius:16,borderWidth:1,borderColor:color,backgroundColor:pressed?colors.chip:colors.surface,flexDirection:'row',gap:12,alignItems:'center',minHeight:summary.tone==='neutral'?56:72})}>
      <ClubIcon color={color} size={26}/>
      <View style={{flex:1,minWidth:0,gap:5}}><Text variant="bodyStrong">{teams===1?`Captain · ${state.data.teams[0].name}`:'Captain responsibilities'}</Text>
        <Text variant="caption" tone="secondary">{teams} {teams===1?'team':'teams'} · {summary.message}  ›</Text>
      </View>
    </Pressable>
  </View>;
}
