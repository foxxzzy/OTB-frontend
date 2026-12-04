import {useCallback, useRef, useState} from 'react';
import {ScrollView, View, useWindowDimensions} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {TextField} from '@/components/ui/TextField';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {getEcfResults, linkEcfResult} from '@/features/ecf/archiveRepository';
import {gameDifferences, suggestedGames} from '@/features/ecf/archiveModel';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {listMyGames} from '@/features/games/gameRepository';
import type {Game} from '@/features/games/gameTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

type Pair = {game: Game; result: EcfResult};
type Source = {game: Game; result?: never} | {game?: never; result: EcfResult};
/** The existing link RPC and comparison rules, presented from either record. */
export function EcfLinkSheet({game, result, onClose, onLinked}: Source & {onClose: () => void; onLinked: (gameId: string) => void}) {
 const load = useCallback(async (signal?: AbortSignal) => {
  if (game) {
   const archive = await getEcfResults(signal);
   return archive.results.filter(r => !r.recordedGameId && !r.needs_review).map(r => ({game, result: r}));
  }
  const games = await listMyGames(signal);
  const suggested = new Set(suggestedGames(games, result).map(item => item.game.id));
  return games.filter(g => !g.ecfResultId).sort((a, b) => Number(suggested.has(b.id)) - Number(suggested.has(a.id))).map(g => ({game: g, result}));
 }, [game, result]);
 const {state, reload} = useFocusedData(load, 'Couldn’t load games to link.');
 const [query, setQuery] = useState(''), [chosen, setChosen] = useState<Pair|null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string|null>(null);
 const pending = useRef(false), {height} = useWindowDimensions();
 const differences = chosen ? gameDifferences(chosen.game, chosen.result) : [];
 const candidates = state.status === 'ready' ? state.data.filter(pair => `${pair.result.opponent_name} ${pair.game.opponent.name} ${pair.result.played_on} ${pair.game.playedOn} ${pair.result.event_name ?? ''} ${pair.game.eventName ?? ''}`.toLowerCase().includes(query.trim().toLowerCase())) : [];
 const link = async () => {
  if (!chosen || pending.current || chosen.result.needs_review) return;
  pending.current = true; setBusy(true); setError(null);
  try {await linkEcfResult(chosen.game.id, chosen.result.id, differences.length > 0); onLinked(chosen.game.id);} catch (e) {setError(getErrorMessage(e, 'Couldn’t link this game.'));} finally {pending.current = false; setBusy(false);}
 };
 return <BottomSheet visible title={chosen ? 'Confirm ECF link' : game ? 'Link ECF result' : 'Link a recorded game'} onClose={() => {if (!pending.current) onClose();}}>
  <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={{maxHeight: height * .65}} contentContainerStyle={{gap: 12, paddingTop: 12}}>
   {chosen ? <>
    <Text variant="bodyStrong">{chosen.game.opponent.name} · {chosen.game.playedOn}</Text>
    {differences.map(difference => <Text key={difference} tone="warning">{difference}</Text>)}
    <Text tone="secondary">This keeps the recorded game, moves and privacy settings. Official ECF data stays separate.</Text>
    <Button label={busy ? 'Linking…' : differences.length ? 'Confirm link despite differences' : 'Link this game'} disabled={busy} onPress={() => void link()}/>
    <Button label="Choose another game" variant="ghost" disabled={busy} onPress={() => {setChosen(null); setError(null);}}/>
   </> : <>
    {state.status === 'loading' && <LoadingState inset={false} variant="games" count={2}/>}
    {state.status === 'error' && <ErrorState state={state} onRetry={reload} local/>}
    {state.status === 'ready' && <>
     <TextField label="Search games" placeholder="Opponent, event or date" value={query} onChangeText={setQuery}/>
     {!candidates.length && <Text tone="muted">No unlinked {game ? 'official results' : 'recorded games'} match. Already linked and ambiguous records cannot be linked again here.</Text>}
     <View style={{marginHorizontal: -20}}>{candidates.map(pair => <NavigationRow key={game ? pair.result.id : pair.game.id} label={game ? pair.result.opponent_name : pair.game.opponent.name} detail={`${game ? pair.result.played_on : pair.game.playedOn} · ${game ? pair.result.result : pair.game.result}`} onPress={() => {setChosen(pair); setError(null);}}/>)}</View>
    </>}
   </>}
   {error && <Text accessibilityRole="alert" tone="loss">{error}</Text>}
  </ScrollView>
 </BottomSheet>;
}
