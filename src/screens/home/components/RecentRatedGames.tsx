import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import {SectionHeader} from '@/components/layout/SectionHeader';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {getEcfResults} from '@/features/ecf/archiveRepository';
import {ECF_DOMAIN_LABEL} from '@/features/ecf/archiveModel';
import {getGameOutcome,OUTCOME_LABELS} from '@/features/games/gameOutcome';
import type {Game} from '@/features/games/gameTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {formatShortDate} from '@/utils/formatDate';
import {layout,useTheme} from '@/styles';

export function RecentRatedGames({games}:{games:Game[]}){
 const navigation=useNavigation();const {colors}=useTheme();
 const {state,reload}=useFocusedData(getEcfResults,'Couldn’t load rated games.',20_000);
 const archive=state.status==='ready'?state.data:null;
 const results=[...new Map((archive?.results ?? []).map(r=>[r.id,r])).values()]
  .sort((a,b)=>b.played_on.localeCompare(a.played_on)||a.id.localeCompare(b.id)).slice(0,3);
 return <View style={{marginTop:24}}>
  <SectionHeader title="Recent rated games" inset action={{label:'View history',onPress:()=>navigation.navigate('MainTabs',{screen:'Games'})}} style={{paddingBottom:8}}/>
  <View style={{marginHorizontal:layout.screenGutter,paddingHorizontal:14,borderWidth:1,borderColor:colors.hairline,borderRadius:16,backgroundColor:colors.surface}}>
   {state.status==='loading' && <LoadingState inset={false} variant="gameRows" label="Loading rated games" count={3}/>}
   {archive?.linked && archive.refreshing && !results.length && <Text variant="caption" tone="muted" style={{paddingVertical:14}}>Official results are updating. You can keep using the app.</Text>}
   {state.status==='error' && <ErrorState state={state} onRetry={reload}/>}
   {archive && !results.length && !(archive.linked && archive.refreshing) && <View style={{paddingVertical:16,gap:6}}>
    <Text variant="bodyStrong">{archive.linked?'No rated games available yet':'Connect your ECF account'}</Text>
    {archive.linked?<Text variant="caption" tone="muted">{archive.refreshing?'Your results are updating.':'Official results will appear here when available.'}</Text>
     :<Button label="Link ECF" variant="link" onPress={()=>navigation.navigate('ChessIdentitySettings')}/>}
   </View>}
   {results.map((result,index)=>{
    const game=games.find(g=>g.ecfResultId===result.id || g.id===result.recordedGameId);
    const hasMoves=!!game?.moves.length;
    const outcome=getGameOutcome({result:result.result,colour:result.colour});
    const open=()=>!result.needs_review && hasMoves && game?navigation.navigate('GameDetails',{gameId:game.id}):navigation.navigate('EcfResult',{resultId:result.id});
    return <View key={result.id} style={{paddingVertical:12,borderBottomWidth:index<results.length-1?1:0,borderBottomColor:colors.hairlineFaint,flexDirection:'row',alignItems:'center',gap:10}}>
     <View style={{flex:1,minWidth:0,gap:5}}>
      <Text variant="bodyStrong">vs {result.opponent_name}</Text>
      <Text variant="caption" tone={outcome==='win'?'win':outcome==='loss'?'loss':'secondary'}>{OUTCOME_LABELS[outcome]}</Text>
      <Text variant="caption" tone="muted">{formatShortDate(result.played_on)} · ECF {ECF_DOMAIN_LABEL[result.domain]}</Text>
     </View>
     <Button label={result.needs_review?'Review result':hasMoves?'Open game':result.recordedGameId?'View game':'Add moves'} size="small" variant={hasMoves?'link':'secondary'} onPress={open}/>
    </View>;
   })}
  </View>
 </View>;
}
