import {useCallback, useState} from 'react';
import {Pressable, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {EmptyState} from '@/components/ui/EmptyState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {IconButton} from '@/components/ui/IconButton';
import {ShareIcon} from '@/components/ui/icons';
import {LoadingState} from '@/components/ui/LoadingState';
import {Text} from '@/components/ui/Text';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {toPgn} from '@/features/games/gameExport';
import {getMyGame} from '@/features/games/gameRepository';
import type {Game} from '@/features/games/gameTypes';
import {MoveEntryModeSheet} from '@/features/games/moveEntry/MoveEntryModeSheet';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {useDisplayName} from '@/features/profile/useProfile';
import {SCANNING_AVAILABLE} from '@/features/scanning/scanningAvailability';
import {GameSavedSheet} from '@/features/sharing/GameSavedSheet';
import {ShareEditorSheet} from '@/features/sharing/ShareEditorSheet';
import {ReportingAccessSheet} from '@/features/sharing/ReportingAccessSheet';
import {getShareEditor} from '@/features/sharing/sharingRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useTheme} from '@/styles';
import {GameActionBar} from './components/GameActionBar';
import {GameActionsSheet, type GameMenuSection} from './components/GameActionsSheet';
import {GameInfoSheet, UnlinkEcfSheet} from './components/GameInfoSheet';
import {GameMovesSection} from './components/GameMovesSection';
import {GameSummary, officialGameSummary} from './components/GameSummary';
import {GameShareSheet, gameSharingStatus} from './components/GameShareSheet';
import {ImportPgnSheet} from './components/ImportPgnSheet';
import {NoMovesRecorded} from './components/NoMovesRecorded';
import {AddMovesSheet} from './components/AddMovesSheet';
import {EcfLinkSheet} from './components/EcfLinkSheet';

type Sheet = 'options'|'share'|'shareEditor'|'reporting'|'addMoves'|'moveMode'|'pgn'|'info'|'link'|'unlink'|null;

export function GameDetailsScreen({route}: RootScreenProps<'GameDetails'>) {
 const load = useCallback((signal?: AbortSignal) => getMyGame(route.params.gameId, signal), [route.params.gameId]);
 const {state, reload} = useFocusedData(load, 'We couldn’t load this game.');
 // getMyGame explicitly filters by the authenticated owner and RLS. Other viewers
 // must use the separate privacy-safe shared/club-record routes, never this model.
 if (state.status === 'ready' && state.data) return <RecordedGameDetails key={state.data.id} game={state.data} onChanged={reload} refreshing={state.refreshing} offerSharing={route.params.offerSharing ?? false}/>;
 return <Screen header={<ScreenHeader backLabel="Games"/>}>
  {state.status === 'loading' && <LoadingState variant="board"/>}
  {state.status === 'error' && <ErrorState title="Couldn’t load this game" state={state} onRetry={reload}/>}
  {state.status === 'ready' && <EmptyState title="Game not found" message="This game may have been deleted or is not available to your account."/>}
 </Screen>;
}

/** Shared layout for an owner-loaded game and the owner's official result route. */
export function RecordedGameDetails({game, onChanged, refreshing = false, offerSharing = false, official}: {game: Game; onChanged: () => Promise<void>; refreshing?: boolean; offerSharing?: boolean; official?: EcfResult}) {
 const navigation = useNavigation(), toast = useToast(), {colors} = useTheme(), ownerName = useDisplayName();
 const [sheet, setSheet] = useState<Sheet>(null), [savedPrompt, setSavedPrompt] = useState(offerSharing);
 const loadShare = useCallback((signal?: AbortSignal) => getShareEditor(game.id, signal), [game.id]);
 const sharing = useFocusedData(loadShare, 'Couldn’t check sharing status.');
 const hasMoves = game.moves.length > 0;
 const changed = () => {void onChanged(); void sharing.reload();};
 const open = (next: Sheet) => () => setSheet(next);
 const go = (action: () => void) => () => {setSheet(null); action();};
 const edit = go(() => navigation.navigate('GameEditor', {gameId: game.id}));
 const enter = go(() => navigation.navigate('MoveEntry', {gameId: game.id, mode: 'board'}));
 const copyPgn = go(async () => {try {await Clipboard.setStringAsync(toPgn(game, ownerName)); toast('PGN copied');} catch {toast('Couldn’t copy the PGN');}});
 const officialAction = official ? open('info') : go(() => {if (game.ecfResultId) navigation.navigate('EcfResult', {resultId: game.ecfResultId});});
 const sections: GameMenuSection[] = [
  {title: 'Your game', actions: [{label: 'Edit game', onPress: edit}, {label: hasMoves ? 'Edit moves' : 'Add game moves', onPress: open(hasMoves ? 'moveMode' : 'addMoves')}, {label: hasMoves ? 'Replace moves from PGN' : 'Paste/import PGN', onPress: open('pgn')}, ...(hasMoves ? [{label: 'Copy PGN', onPress: copyPgn}] : []), ...(SCANNING_AVAILABLE && !hasMoves ? [{label: 'Scan scoresheet', onPress: go(() => navigation.navigate('Camera', {gameId: game.id}))}] : [])]},
  {title: 'Sharing & club access', actions: [...(hasMoves ? [{label: 'Manage sharing', onPress: open('share')}] : []), {label: 'Club reporting access', onPress: open('reporting')}]},
  {title: 'Details & official result', actions: [{label: 'Game information', onPress: open('info')}, ...(game.ecfResultId ? [{label: 'View official ECF result', onPress: officialAction}, {label: 'Unlink ECF result', onPress: open('unlink')}] : [{label: 'Link ECF result', onPress: open('link')}])]},
 ];
 const dismissSaved = () => {setSavedPrompt(false); navigation.setParams({offerSharing: false});};
 return <Screen width="regular" bottomSpacing={24} onRefresh={changed} refreshing={refreshing}
  header={<ScreenHeader backLabel="Games" actions={<>
   {hasMoves && <IconButton testID="game-share" accessibilityLabel="Game sharing" onPress={open('share')}><ShareIcon color={colors.copper}/></IconButton>}
   <IconButton testID="game-options" accessibilityLabel="More actions" onPress={open('options')}><Text variant="rowTitle" style={{fontSize: 22}}>···</Text></IconButton>
  </>}/>}
  footer={hasMoves ? <GameActionBar onAnalyse={() => navigation.navigate('Analysis', {gameId: game.id})}/> : undefined}
 >
  <View style={{paddingHorizontal: 20, gap: 18}}>
   <GameSummary game={official ? officialGameSummary(official) : game} verified={!!game.ecfResultId} onOpenOpponent={() => navigation.navigate('Opponent', {playerId: game.opponent.id})}/>
   {hasMoves ? <GameMovesSection key={`${game.id}:${game.moves.join(' ')}`} game={game} onCorrectMoves={open('moveMode')}/> : <NoMovesRecorded official={!!game.ecfResultId} onAddMoves={open('addMoves')}/>}
   {hasMoves && <Pressable accessibilityRole="button" accessibilityLabel={`Game sharing: ${gameSharingStatus(sharing.state)}`} onPress={open('share')} style={{minHeight: 44, justifyContent: 'center', alignItems: 'center'}}><Text variant="caption" tone="muted">{gameSharingStatus(sharing.state)}</Text></Pressable>}
  </View>
  {sheet === 'options' && <GameActionsSheet sections={sections} gameId={game.id} onClose={open(null)} onDeleted={() => {setSheet(null); toast('Game deleted'); navigation.goBack();}}/>}
  {sheet === 'info' && <GameInfoSheet game={game} official={official} onClose={open(null)}/>}
  {sheet === 'unlink' && <UnlinkEcfSheet gameId={game.id} onClose={open(null)} onUnlinked={() => {setSheet(null); changed(); toast('Unlinked. Your recorded game is kept.');}}/>}
  {sheet === 'link' && <EcfLinkSheet game={game} onClose={open(null)} onLinked={() => {setSheet(null); changed(); toast('Official result linked');}}/>}
  {sheet === 'share' && <GameShareSheet gameId={game.id} state={sharing.state} reload={sharing.reload} onClose={open(null)} onConfigure={open('shareEditor')} onView={goShareId => {setSheet(null); navigation.navigate('SharedGame', {shareId: goShareId});}} onChanged={() => {void sharing.reload(); toast('Sharing updated');}}/>}
  {sheet === 'shareEditor' && <ShareEditorSheet game={game} onClose={open(null)} onChanged={() => {void sharing.reload(); toast('Sharing updated');}}/>}
  {sheet === 'reporting' && <ReportingAccessSheet gameId={game.id} onClose={open(null)}/>}
  {sheet === 'addMoves' && <AddMovesSheet onClose={open(null)} onBoard={enter} onPgn={open('pgn')}/>}
  {sheet === 'moveMode' && <MoveEntryModeSheet visible onClose={open(null)} onChoose={mode => {setSheet(null); navigation.navigate('MoveEntry', {gameId: game.id, mode});}}/>}
  {sheet === 'pgn' && <ImportPgnSheet visible game={game} onClose={open(null)} onSaved={() => {setSheet(null); changed(); toast('Moves saved');}}/>}
  <GameSavedSheet visible={savedPrompt} onClose={dismissSaved} onShare={() => {dismissSaved(); setSheet('shareEditor');}}/>
 </Screen>;
}
