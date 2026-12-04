import {ErrorState} from '@/components/ui/RequestFeedback';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList,View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { AddGameSheet } from '@/features/games/components/AddGameSheet';
import { SCANNING_AVAILABLE } from '@/features/scanning/scanningAvailability';
import { GameRow } from '@/features/games/components/GameRow';
import { listMyGames } from '@/features/games/gameRepository';
import type { Game } from '@/features/games/gameTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {SegmentedControl} from '@/components/ui/SegmentedControl';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {layout} from '@/styles';
import {getEcfResults,refreshEcfResults} from '@/features/ecf/archiveRepository';
import {combineArchive,filterArchive} from '@/features/ecf/archiveModel';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {EcfResultRow} from './components/EcfResultRow';

import { GameFiltersSheet } from './components/GameFiltersSheet';
import { GamesHeader } from './components/GamesHeader';
import { getOpeningOptions } from './gameFilterOptions';
import { useGameFilters } from './useGameFilters';

const NO_GAMES: Game[] = [];

// The full game library: search, a four-way result segment, and further
// filters behind a sheet.
export function GamesScreen() {
  const navigation = useNavigation();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [source,setSource]=useState<'all'|'ecf'|'unlinked'>('all');
  const [refreshing,setRefreshing]=useState(false);
  const toast=useToast();
  const archive=useFocusedData(getEcfResults,'Couldn’t load ECF results.');
  const official=archive.state.status==='ready'?archive.state.data:null;
  useEffect(()=>{
    if(!official?.refreshing)return;
    const started=Date.now();const timer=setInterval(()=>{if(Date.now()-started>240_000)clearInterval(timer);else void archive.reload();},3000);
    return ()=>clearInterval(timer);
  },[official?.refreshing,archive.reload]);
  const { state, reload } = useFocusedData(listMyGames, 'We couldn’t load your games.');
  const games = state.status === 'ready' ? state.data : NO_GAMES;
  const { filters, activeSheetFilterCount, updateFilters, clearFilters } = useGameFilters(games);
  const entries=useMemo(()=>combineArchive(games,official?.results??[]),[games,official]);
  const filteredEntries=useMemo(()=>filterArchive(entries,source,filters),[entries,source,filters]);
  const openingOptions = useMemo(() => getOpeningOptions(games), [games]);

  const openGame = useCallback((game: Game) => navigation.navigate('GameDetails', { gameId: game.id }), [navigation]);
  const openOfficial=(r:EcfResult)=>{
    const linked=games.find(g=>g.ecfResultId===r.id);
    if(linked?.moves.length)openGame(linked);else navigation.navigate('EcfResult',{resultId:r.id});
  };
  // The "do you have the scoresheet?" prompt only makes sense once scanning exists.
  const addGame = () => (SCANNING_AVAILABLE ? setIsAddOpen(true) : navigation.navigate('GameEditor'));
  const refresh = async () => {
    if(refreshing || official?.refreshing)return;
    setRefreshing(true);
    try {
      const [,refreshed]=await Promise.all([reload(), official?.linked ? refreshEcfResults() : Promise.resolve()]);
      if(refreshed?.refreshMessage)toast(refreshed.refreshMessage);
      await archive.reload();
    } catch(error) { toast(error instanceof Error ? error.message : 'Couldn’t refresh your games.'); }
    finally { setRefreshing(false); }
  };

  const emptyContent = (() => {
    if ((state.status === 'loading' || archive.state.status === 'loading') && !entries.length) return <LoadingState variant={source==='unlinked' || official && !official.linked?'recordedGames':'games'} fill style={{paddingHorizontal:layout.screenGutter}} />;
    if (state.status === 'error') {
      return <ErrorState title="Couldn’t load your games" state={state} onRetry={reload}/>;
    }
    if(source==='ecf' && official && !official.linked)return <EmptyState title="Connect your ECF identity"
      message="Link your ECF code to see official results here." action={{label:'Connect ECF',onPress:()=>navigation.navigate('ChessIdentitySettings')}}/>;
    if(archive.state.status==='error' && source!=='unlinked')return <ErrorState state={archive.state} onRetry={archive.reload} title="Couldn’t load rated games"/>;
    if(official?.refreshing && !entries.length)return <EmptyState title="Official results are updating" message="You can keep using the app while your ECF history updates."/>;
    if (entries.length === 0) {
      return (
        <EmptyState
          title="No games yet"
          message={
            SCANNING_AVAILABLE
              ? 'Scan a scoresheet, or add a game by hand, and it will appear here.'
              : 'Add a game you played, with its moves, and it will appear here.'
          }
          action={{ label: 'Add a game', onPress: addGame }}
        />
      );
    }
    return (
      <EmptyState
        title="No games match"
        message="Try a different result, colour or search term."
        action={{ label: 'Clear filters', onPress: ()=>{clearFilters();setSource('all');} }}
      />
    );
  })();

  return (
    <Screen mode="fixed" bottomSpacing={0}>
      <FlatList
        refreshing={refreshing || !!official?.refreshing}
        onRefresh={refresh}
        data={filteredEntries}
        keyExtractor={entry=>entry.key}
        renderItem={({item})=>item.official
          ? <EcfResultRow result={item.official} onPress={openOfficial} linked={!!item.game} hasMoves={!!item.game?.moves.length}/>
          : <GameRow game={item.game!} onPress={openGame} card caption={item.game?.ecfResultId?`ECF linked · ${item.game.moves.length?'Moves available':'Add moves'}`:'Recorded game · Not ECF linked'}/>}
        ListHeaderComponent={
          <>
          <GamesHeader
            onAddGame={addGame}
            filters={filters}
            activeSheetFilterCount={activeSheetFilterCount}
            onChangeFilters={updateFilters}
            onOpenFilters={() => setIsSheetOpen(true)}
          />
          <View style={{padding:layout.screenGutter,gap:10}}>
            <SegmentedControl fill value={source} onChange={setSource} options={[{value:'all',label:'All'},{value:'ecf',label:'ECF games'},{value:'unlinked',label:'Unlinked'}]}/>
            {archive.state.status==='error' && entries.length>0 && <ErrorState state={archive.state} onRetry={archive.reload} title="Couldn’t load rated games"/>}
            {state.status==='error' && entries.length>0 && <ErrorState state={state} onRetry={reload} title="Couldn’t load saved games"/>}
            {official?.linked && <>
              {official.sync.some(s=>s.sync_error) && <Text variant="caption" tone="warning">Couldn’t refresh ECF results. Pull down to retry.</Text>}
            </>}
          </View>
          </>
        }
        ListEmptyComponent={emptyContent}
        contentContainerStyle={{ paddingBottom: 96 }}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
      />
      <GameFiltersSheet
        visible={isSheetOpen}
        onClose={() => setIsSheetOpen(false)}
        filters={filters}
        openingOptions={openingOptions}
        resultCount={filteredEntries.length}
        onChangeFilters={updateFilters}
        onClear={clearFilters}
      />
      <AddGameSheet visible={isAddOpen} onClose={() => setIsAddOpen(false)} />
    </Screen>
  );
}
