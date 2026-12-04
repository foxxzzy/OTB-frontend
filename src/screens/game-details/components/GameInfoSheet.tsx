import {useCallback, useRef, useState} from 'react';
import {ScrollView, View, useWindowDimensions} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {KeyValueRow} from '@/components/ui/KeyValueRow';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {Text} from '@/components/ui/Text';
import {getEcfResult, linkEcfResult} from '@/features/ecf/archiveRepository';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {gameDifferences} from '@/features/ecf/archiveModel';
import type {Game} from '@/features/games/gameTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {GameInfoList} from './GameInfoList';

export function OfficialEcfDetails({result}: {result: EcfResult}) {
 const checked = result.last_synced_at ? result.last_synced_at.slice(0, 16).replace('T', ' ') + ' UTC' : null;
 const rows = [['Opponent ECF number', result.opponent_number], ['Official event', result.event_name], ['Event code', result.event_code], ['Section', result.section_name], ['Organiser', result.organiser], ['Last checked', checked]].filter(([, value]) => value);
 return <View style={{gap: 6}}><Text variant="bodyStrong">Official ECF details</Text>{rows.map(([label, value]) => <KeyValueRow key={label} label={label!} value={value!}/>)}<Text variant="caption" tone="muted">ECF supplies the result, not the recorded moves.</Text>{result.needs_review && <Text tone="warning">{result.review_reason || 'This result needs review before a new game can be linked.'}</Text>}</View>;
}
function LinkedDetails({game}: {game: Game}) {
 const load = useCallback((signal?: AbortSignal) => getEcfResult(game.ecfResultId!, signal), [game.ecfResultId]);
 const {state, reload} = useFocusedData(load, 'Couldn’t load official details.');
 return <>{state.status === 'loading' && <LoadingState variant="detail" inset={false} count={1}/>}{state.status === 'error' && <ErrorState state={state} onRetry={reload} local/>}{state.status === 'ready' && <><OfficialEcfDetails result={state.data}/>{gameDifferences(game, state.data).map(difference => <Text key={difference} tone="warning">{difference}</Text>)}</>}</>;
}
export function GameInfoSheet({game, official, onClose}: {game?: Game; official?: EcfResult; onClose: () => void}) {
 const {height} = useWindowDimensions();
 return <BottomSheet visible title="Game information" onClose={onClose}><ScrollView style={{maxHeight: height * .65}} contentContainerStyle={{gap: 16, paddingTop: 12, paddingBottom: 12}}>
  {game && <><GameInfoList game={game}/>{game.round && <KeyValueRow label="Round" value={game.round}/>}<KeyValueRow label="Played on" value={game.playedOn}/>{game.eventName && <KeyValueRow label="Recorded event" value={game.eventName}/>}<KeyValueRow label="Recorded result" value={game.result}/>{game.opponent.ecfCode && <KeyValueRow label="Opponent ECF code" value={game.opponent.ecfCode}/>}{game.opponentUsername && <KeyValueRow label="Opponent username" value={game.opponentUsername}/>}</>}
  {official ? <><OfficialEcfDetails result={official}/>{game && gameDifferences(game, official).map(difference => <Text key={difference} tone="warning">{difference}</Text>)}</> : game?.ecfResultId ? <LinkedDetails game={game}/> : null}
 </ScrollView></BottomSheet>;
}
export function UnlinkEcfSheet({gameId, onClose, onUnlinked}: {gameId: string; onClose: () => void; onUnlinked: () => void}) {
 const [busy, setBusy] = useState(false), [error, setError] = useState<string|null>(null), pending = useRef(false);
 return <BottomSheet visible title="Unlink official result?" onClose={() => {if (!pending.current) onClose();}}><View style={{gap: 14, paddingTop: 10}}>
  <Text tone="secondary">Your recorded game and moves stay saved. The official ECF result is kept separately and can be linked again later.</Text>
  {error && <Text accessibilityRole="alert" tone="loss">{error}</Text>}
  <Button label={busy ? 'Unlinking…' : 'Unlink ECF result'} disabled={busy} onPress={async () => {if (pending.current) return; pending.current = true; setBusy(true); setError(null); try {await linkEcfResult(gameId, null); onUnlinked();} catch (e) {setError(getErrorMessage(e, 'Couldn’t unlink this result.'));} finally {pending.current = false; setBusy(false);}}}/>
  <Button label="Keep linked" variant="ghost" onPress={onClose} disabled={busy}/>
 </View></BottomSheet>;
}
