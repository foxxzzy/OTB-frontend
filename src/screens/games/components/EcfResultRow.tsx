import {Pressable,View} from 'react-native';
import {Text} from '@/components/ui/Text';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {ECF_DOMAIN_LABEL} from '@/features/ecf/archiveModel';
import {getGameOutcome,OUTCOME_LABELS} from '@/features/games/gameOutcome';
import {layout,listCard,useTheme} from '@/styles';
export function EcfResultRow({result,onPress,linked=false,hasMoves=false}:{result:EcfResult;onPress:(r:EcfResult)=>void;linked?:boolean;hasMoves?:boolean}){
  const {colors}=useTheme();const outcome=getGameOutcome({result:result.result,colour:result.colour});
  return <Pressable accessibilityRole="button" onPress={()=>onPress(result)} style={({pressed})=>({marginHorizontal:layout.screenGutter,marginBottom:listCard.gameSpacing,padding:listCard.gamePadding,gap:6,borderWidth:1,borderRadius:listCard.radius,borderColor:colors.hairline,backgroundColor:pressed?colors.chip:colors.surface})}>
    <View style={{flexDirection:'row',gap:12}}><Text variant="rowTitle" style={{flex:1}}>{result.opponent_name}</Text><Text tone={outcome==='win'?'win':outcome==='loss'?'loss':'secondary'}>{OUTCOME_LABELS[outcome]}</Text></View>
    <Text variant="caption" tone="secondary">{result.played_on} · {ECF_DOMAIN_LABEL[result.domain]} · {result.colour}</Text>
    {result.event_name && <Text variant="caption" tone="muted">{result.event_name}</Text>}
    <Text variant="caption" tone={result.needs_review?'warning':'accent'}>{result.needs_review?'ECF source changed · review needed':linked?`ECF linked · ${hasMoves?'Moves available':'Add moves'}`:'ECF result · Add moves'}</Text>
  </Pressable>;
}
