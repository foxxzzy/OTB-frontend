import {useCallback, useState} from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {IconButton} from '@/components/ui/IconButton';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {getEcfResult} from '@/features/ecf/archiveRepository';
import {listMyGames} from '@/features/games/gameRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {RecordedGameDetails} from '@/screens/game-details/GameDetailsScreen';
import {GameSummary, officialGameSummary} from '@/screens/game-details/components/GameSummary';
import {NoMovesRecorded} from '@/screens/game-details/components/NoMovesRecorded';
import {AddMovesSheet} from '@/screens/game-details/components/AddMovesSheet';
import {GameActionsSheet} from '@/screens/game-details/components/GameActionsSheet';
import {GameInfoSheet} from '@/screens/game-details/components/GameInfoSheet';
import {EcfLinkSheet} from '@/screens/game-details/components/EcfLinkSheet';

export function EcfResultScreen({route}: RootScreenProps<'EcfResult'>) {
 const navigation = useNavigation(), toast = useToast();
 const load = useCallback(async (signal?: AbortSignal) => {
  const [result, games] = await Promise.all([getEcfResult(route.params.resultId, signal), listMyGames(signal)]);
  return {result, games};
 }, [route.params.resultId]);
 const {state, reload} = useFocusedData(load, 'Couldn’t load this ECF result.');
 const [sheet, setSheet] = useState<'add'|'link'|'options'|'info'|null>(null);
 const data = state.status === 'ready' ? state.data : null, result = data?.result;
 const linked = data?.games.find(game => game.ecfResultId === result?.id);
 if (linked && result) return <RecordedGameDetails key={linked.id} game={linked} official={result} onChanged={reload} refreshing={state.status === 'ready' && state.refreshing}/>;
 const attach = (mode: 'board'|'pgn') => {if (!result || result.needs_review) return; setSheet(null); navigation.navigate('GameEditor', {ecfResultId: result.id, attachMode: mode});};
 return <Screen header={<ScreenHeader backLabel="Games" actions={result && <IconButton accessibilityLabel="More actions" onPress={() => setSheet('options')}><Text variant="rowTitle" style={{fontSize: 22}}>···</Text></IconButton>}/>} onRefresh={() => void reload()} refreshing={state.status === 'ready' && !!state.refreshing}>
  {state.status === 'loading' && <LoadingState variant="board"/>}
  {state.status === 'error' && <ErrorState title="Result unavailable" state={state} onRetry={reload}/>}
  {result && <View style={{paddingHorizontal: 20, gap: 18}}>
   <GameSummary game={officialGameSummary(result)} verified/>
   {result.needs_review && <Text tone="warning">{result.review_reason || 'This official result needs review before moves can be linked.'}</Text>}
   <NoMovesRecorded official onAddMoves={() => setSheet('add')} disabled={result.needs_review}/>
  </View>}
  {result && sheet === 'add' && <AddMovesSheet onClose={() => setSheet(null)} onBoard={() => attach('board')} onPgn={() => attach('pgn')} onLink={() => setSheet('link')}/>}
  {result && sheet === 'link' && <EcfLinkSheet result={result} onClose={() => setSheet(null)} onLinked={gameId => {setSheet(null); void reload(); navigation.navigate('GameDetails', {gameId}); toast('Existing game linked. Moves and sharing are preserved.');}}/>}
  {result && sheet === 'options' && <GameActionsSheet onClose={() => setSheet(null)} sections={[{title: 'Official result', actions: [{label: 'ECF result details', onPress: () => setSheet('info')}, ...(!result.needs_review ? [{label: 'Link an existing recorded game', onPress: () => setSheet('link')}] : [])]}]}/>}
  {result && sheet === 'info' && <GameInfoSheet official={result} onClose={() => setSheet(null)}/>}
 </Screen>;
}
