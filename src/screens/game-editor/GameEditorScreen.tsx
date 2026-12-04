import {ErrorState} from '@/components/ui/RequestFeedback';
import { StackActions, useNavigation } from '@react-navigation/native';
import {randomUUID} from 'expo-crypto';
import { useCallback, useState, useRef } from 'react';

import type { RootScreenProps } from '@/app/navigation/routes';
import { FocusedScreen } from '@/components/layout/FocusedScreen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { emptyGameForm, gameFormErrors, gameToForm, toGameInput, type GameFormValues } from '@/features/games/form/gameForm';
import {useFormValidation} from '@/hooks/useFormValidation';
import { GameFormFields } from '@/features/games/form/GameFormFields';
import { getMyGame, insertGame, updateGame } from '@/features/games/gameRepository';
import type { Game, GameInput } from '@/features/games/gameTypes';
import { MoveEntryModeSheet, type MoveEntryMode } from '@/features/games/moveEntry/MoveEntryModeSheet';
import { MoveEntryPanel } from '@/features/games/moveEntry/MoveEntryPanel';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { todayIsoDate } from '@/utils/formatDate';
import {TextField} from '@/components/ui/TextField';
import {getEcfResult} from '@/features/ecf/archiveRepository';
import {gameDifferences} from '@/features/ecf/archiveModel';
import type {EcfResult} from '@/features/ecf/archiveTypes';
import {listMyGames} from '@/features/games/gameRepository';
import {createManualPlayer} from '@/features/players/playerRepository';
import {getGameOutcome} from '@/features/games/gameOutcome';
import {readPgnForGame} from '@/features/games/pgn';

// Adding a game by hand: its details and result, then its moves (on the
// board or typed), saved to Supabase together. Editing an existing game
// changes its details only; its moves are edited from the game page.
export function GameEditorScreen({ route }: RootScreenProps<'GameEditor'>) {
  const gameId = route.params?.gameId;
  if(!gameId && route.params?.ecfResultId)return <CreateFromEcf resultId={route.params.ecfResultId} attachMode={route.params.attachMode??'board'}/>;
  if (!gameId) return <GameEditorForm game={null} />;
  return <EditExistingGame gameId={gameId} />;
}

function CreateFromEcf({resultId,attachMode}:{resultId:string;attachMode:'board'|'pgn'}){
  const navigation=useNavigation();
  const load=useCallback(async(signal?:AbortSignal)=>{
    const [result,games]=await Promise.all([getEcfResult(resultId,signal),listMyGames(signal)]);
    if(result.recordedGameId)return {result,values:null};
    if(result.needs_review)throw new Error('Resolve the ECF source ambiguity before creating a linked game.');
    // Reuse a known identity where available; a newly entered opponent follows the existing manual-player flow.
    const opponent=games.find(g=>g.opponent.ecfCode?.slice(0,6)===result.opponent_number)?.opponent ?? await createManualPlayer(result.opponent_name);
    const values:GameFormValues={...emptyGameForm(result.played_on),opponent:{kind:'player',playerId:opponent.id,name:opponent.name},
      colour:result.colour,outcome:getGameOutcome({colour:result.colour,result:result.result}),eventName:result.event_name??'',ratingSystem:'ECF',
      playerRating:result.player_rating?.toString()??'',opponentRating:result.opponent_rating?.toString()??''};
    return {result,values};
  },[resultId]);
  const {state,reload}=useFocusedData(load,'Couldn’t prepare this ECF game.');
  if(state.status==='ready'&&state.data.values)return <GameEditorForm game={null} initialValues={state.data.values} ecfResult={state.data.result} attachMode={attachMode}/>;
  return <FocusedScreen header={<ScreenHeader backLabel="ECF result"/>} actions={null}>
    {state.status==='loading'&&<LoadingState inset={false} variant="form"/>}
    {state.status==='error'&&<ErrorState title="Couldn’t prepare game" state={state} onRetry={reload}/>}
    {state.status==='ready'&&state.data.result.recordedGameId&&<Button label="Open existing recorded game" onPress={()=>navigation.navigate('GameDetails',{gameId:state.data.result.recordedGameId!})}/>}
  </FocusedScreen>;
}

function EditExistingGame({ gameId }: { gameId: string }) {
  const load = useCallback((signal?:AbortSignal) => getMyGame(gameId,signal), [gameId]);
  const { state, reload } = useFocusedData(load, 'We couldn’t load this game.');

  if (state.status === 'ready' && state.data) return <GameEditorForm game={state.data} />;
  return (
    <FocusedScreen topSpacing={10} header={<ScreenHeader backLabel="Cancel" backVariant="plain" />} actions={null}>
      {state.status === 'loading' && <LoadingState inset={false} variant="form" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load this game" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' && <EmptyState title="Game not found" message="This game may have been deleted." />}
    </FocusedScreen>
  );
}

function GameEditorForm({ game,initialValues,ecfResult,attachMode }: { game: Game | null;initialValues?:GameFormValues;ecfResult?:EcfResult;attachMode?:'board'|'pgn' }) {
  const saveId=useRef(randomUUID());
  const saving=useRef(false);
  const navigation = useNavigation();
  const showToast = useToast();
  const [values, setValues] = useState<GameFormValues>(() => initialValues ?? (game ? gameToForm(game) : emptyGameForm(todayIsoDate())));
  const [linkWarnings,setLinkWarnings]=useState<string[]>([]);
  const [pgnDraft,setPgnDraft]=useState<string|null>(null);
  // A new game gets its opening from the moves entered next; an existing game
  // without moves can keep a hand-entered ECO.
  const showEco = game !== null && game.moves.length === 0;
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  // Adding a game: details first, then the moves.
  const [details, setDetails] = useState<GameInput | null>(null);
  const [isModeSheetOpen, setIsModeSheetOpen] = useState(false);
  const [moveEntryMode, setMoveEntryMode] = useState<MoveEntryMode | null>(null);
  const validation=useFormValidation(gameFormErrors(values,todayIsoDate(),{includeEco:showEco}));
  const pgnValidation=useFormValidation({pgn:pgnDraft!==null && !pgnDraft.trim()?'Paste the game’s PGN.':undefined});

  const update = (changes: Partial<GameFormValues>) => {
    setValues((current) => ({ ...current, ...changes }));
    setError(null);
    setLinkWarnings([]);
  };

  const saveDetails = async () => {
    if (isSaving || !game) return;
    if(!validation.validate())return;
    const parsed = toGameInput(values, todayIsoDate(), { includeEco: showEco });
    if (!parsed.ok) return setError(parsed.message);
    setIsSaving(true);
    try {
      await updateGame(game.id, parsed.input);
      navigation.goBack();
      showToast('Game saved');
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'We couldn’t save this game.'));
      setIsSaving(false);
    }
  };

  const continueToMoves = (confirmed=false) => {
    if(isSaving || !validation.validate())return;
    const parsed = toGameInput(values, todayIsoDate(), { includeEco: false });
    if (!parsed.ok) return setError(parsed.message);
    if(ecfResult){
      const opponent=parsed.input.opponent;
      const differences=gameDifferences({...parsed.input,opponent:{name:opponent.kind==='user'?opponent.displayName:opponent.name,ecfCode:null}},ecfResult);
      if(differences.length&&!confirmed){setLinkWarnings(differences);return;}
      setDetails({...parsed.input,ecfResultId:ecfResult.id,confirmEcfConflict:confirmed});
      if(attachMode==='pgn'){pgnValidation.reset();setPgnDraft('');}else setMoveEntryMode('board');
    }else{setDetails(parsed.input);setIsModeSheetOpen(true);}
  };

  const saveNewGame = async (input: GameInput, moves: string[]) => {
    if (saving.current) return;
    saving.current=true;setIsSaving(true);
    setError(null);
    try {
      const created = await insertGame(input, moves,saveId.current);
      navigation.dispatch(StackActions.replace('GameDetails', { gameId: created.id,offerSharing:true }));
      showToast('Game saved');
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'We couldn’t save this game.'));
      saving.current=false;setIsSaving(false);
    }
  };

  if(details && pgnDraft!==null)return <FocusedScreen header={<ScreenHeader backLabel="Details" onBack={()=>setPgnDraft(null)}/>} actions={<Button label={isSaving?'Saving…':'Save linked game'} disabled={isSaving} onPress={()=>{
    if(!pgnValidation.validate())return;
    const parsed=readPgnForGame(pgnDraft,details);if(!parsed.ok){setError(parsed.message);return;}void saveNewGame(details,parsed.moves);
  }}/>}>
    <Text variant="screenTitle">Paste / import PGN</Text><Text tone="secondary">Paste the game’s PGN below. Moves are validated using the existing parser; official ECF metadata is kept separate.</Text>
    <TextField label="PGN" required {...pgnValidation.field('pgn')} multiline monospace accessibilityLabel="PGN" value={pgnDraft} onChangeText={setPgnDraft} autoCorrect={false} autoCapitalize="none" editable={!isSaving}/>
    {error&&<Text tone="loss" accessibilityRole="alert">{error}</Text>}
  </FocusedScreen>;

  if (details && moveEntryMode) {
    return (
      <MoveEntryPanel
        header={<ScreenHeader backLabel="Details" onBack={() => setMoveEntryMode(null)} />}
        title="Enter the moves"
        initialMode={moveEntryMode}
        orientation={details.colour}
        result={details.result}
        saveLabel="Save game"
        isSaving={isSaving}
        error={error}
        onSave={(moves) => saveNewGame(details, moves)}
      />
    );
  }

  return (
    <FocusedScreen
      topSpacing={10}
      header={<ScreenHeader backLabel="Cancel" backVariant="plain" />}
      actions={
        <>
          {error && (
            <Text variant="detail" tone="loss" accessibilityRole="alert" style={{ marginBottom: 6 }}>
              {error}
            </Text>
          )}
          {game ? (
            <Button label={isSaving ? 'Saving…' : 'Save game'} onPress={saveDetails} disabled={isSaving} />
          ) : (
            <Button label={isSaving ? 'Saving…' : attachMode==='pgn'?'Paste PGN':'Enter moves'} onPress={()=>continueToMoves()} disabled={isSaving} />
          )}
        </>
      }
    >
      <Text variant="screenTitle" accessibilityRole="header">
        {game ? 'Edit game' : 'Add a game'}
      </Text>
      <Text variant="body" tone="muted" style={{ marginTop: 6, marginBottom: 22, maxWidth: 320 }}>
        {game ? 'Correct the details of this game.' : 'First the details and result, then the moves.'}
      </Text>

      <GameFormFields values={values} onChange={update} disabled={isSaving} showEco={showEco} validation={validation} />
      {game?.ecfResultId&&<Text variant="caption" tone="muted">These changes update your recorded game, not the official ECF result. The ECF link is kept.</Text>}
      {ecfResult&&<Text tone="muted">Pre-filled from ECF. This recorded game stays private unless you choose to share it. Editing these details does not change the official result.</Text>}
      {!!linkWarnings.length&&<>
        {linkWarnings.map(w=><Text key={w} tone="warning">{w}</Text>)}
        <Button multiline label="Use these details and link despite differences" variant="secondary" onPress={()=>continueToMoves(true)}/>
      </>}

      <MoveEntryModeSheet
        visible={isModeSheetOpen}
        onClose={() => setIsModeSheetOpen(false)}
        onChoose={(mode) => {
          setIsModeSheetOpen(false);
          setMoveEntryMode(mode);
        }}
        onSkip={() => {
          setIsModeSheetOpen(false);
          if (details) void saveNewGame(details, []);
        }}
      />
    </FocusedScreen>
  );
}
