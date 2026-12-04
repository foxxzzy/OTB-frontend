import {AccountReportAction} from '@/features/moderation/AccountReportAction';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {normaliseError,type AppError} from '@/lib/network/errors';
import {withDeadline,REQUEST_POLICY} from '@/lib/network/requests';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, ScrollView, TextInput, View } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ChoiceRow } from '@/components/ui/ChoiceRow';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { isSameOpponent, type OpponentChoice } from '@/features/players/opponentChoice';
import { buildOpponentSuggestions, isListedName } from '@/features/players/opponentSuggestions';
import { createManualPlayer, listMyOpponentChoices } from '@/features/players/playerRepository';
import { searchUsers } from '@/features/profile/profileRepository';
import type { PublicUser } from '@/features/profile/profileTypes';
import { formatUsername, toSearchTerm } from '@/features/profile/usernames';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { layout } from '@/styles';

interface OpponentPickerSheetProps {
  mode?: 'all' | 'accounts';
  /** Review an account link within this same modal, avoiding stacked native modals. */
  confirmation?: ReactNode;
  visible: boolean;
  selected: OpponentChoice | null;
  onSelect: (opponent: OpponentChoice) => void;
  onClose: () => void;
}

type ChoicesState = { status: 'loading' } | { status: 'error'; message: string;error?:AppError } | { status: 'ready'; choices: OpponentChoice[] };
type SearchState = { term: string; users: PublicUser[]; error: AppError | null };

const SEARCH_DELAY_MS = 250;
const MIN_SEARCH_LENGTH = 2;

/**
 * Pick an opponent: search app users by username or display name, pick
 * someone you have played or entered before, or add someone who isn't on
 * OTB by name. New non-users are manual players (no ECF/FIDE identity).
 */
export function OpponentPickerSheet({ visible, selected, onSelect, onClose, mode = 'all', confirmation }: OpponentPickerSheetProps) {
  const searchInput=useRef<ComponentRef<typeof TextInput>>(null);
  const close=()=>{Keyboard.dismiss();onClose();};
  const select=(opponent:OpponentChoice)=>{Keyboard.dismiss();onSelect(opponent);};
  const [known, setKnown] = useState<ChoicesState>({ status: 'loading' });
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ term: '', users: [], error: null });
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [knownRetry,setKnownRetry]=useState(0);const [searchRetry,setSearchRetry]=useState(0);

  useEffect(() => {
    if (!visible) return;
    let active=true;const controller=new AbortController();
    setQuery('');
    setAddError(null);
    setKnown({ status: 'loading' });
    withDeadline(signal=>listMyOpponentChoices(signal),REQUEST_POLICY.readDeadlineMs,controller.signal)
      .then((choices) => active && setKnown({ status: 'ready', choices }))
      .catch((error) => active && setKnown({ status: 'error', message: getErrorMessage(error, 'We couldn’t load your opponents.'),error:normaliseError(error,'We couldn’t load your opponents.') }));
    return()=>{active=false;controller.abort();};
  }, [visible,knownRetry]);

  // Autocomplete: search app users shortly after typing stops.
  const term = toSearchTerm(query);
  useEffect(() => {
    if (term.length < MIN_SEARCH_LENGTH) return setSearch({ term: '', users: [], error: null });
    let isCurrent = true;const controller=new AbortController();
    const timer = setTimeout(() => {
      withDeadline(signal=>searchUsers(term,signal),REQUEST_POLICY.readDeadlineMs,controller.signal)
        .then((users) => isCurrent && setSearch({ term, users, error: null }))
        .catch((error) => isCurrent && setSearch({ term, users: [], error: normaliseError(error, 'We couldn’t search for players.') }));
    }, SEARCH_DELAY_MS);
    return () => {
      isCurrent = false;controller.abort();
      clearTimeout(timer);
    };
  }, [term,searchRetry]);

  const trimmedQuery = query.trim();
  const suggestions = useMemo(
    () => buildOpponentSuggestions(known.status === 'ready' ? known.choices : [], search.term === term ? search.users : [], query),
    [known, search, term, query],
  );
  const isSearching = term.length >= MIN_SEARCH_LENGTH && search.term !== term;
  // A bare "@handle" is a username search, not a name to add.
  const canAdd = mode === 'all' && trimmedQuery.length > 0 && !trimmedQuery.startsWith('@') && !isListedName(suggestions, trimmedQuery);

  const addPlayer = async () => {
    setIsAdding(true);
    setAddError(null);
    try {
      const player = await createManualPlayer(trimmedQuery);
      select({ kind: 'player', playerId: player.id, name: player.name });
    } catch (error) {
      setAddError(getErrorMessage(error, 'We couldn’t add this player.'));
    } finally {
      setIsAdding(false);
    }
  };

  const isEmpty = suggestions.users.length === 0 && (mode === 'accounts' || suggestions.players.length === 0);

  return (
    <BottomSheet visible={visible} onClose={close} onShow={()=>{if(!confirmation)searchInput.current?.focus();}} title={confirmation ? 'Link opponent to account' : mode === 'accounts' ? 'Find their OTB account' : 'Opponent'}>
      {confirmation ?? <>
      <View style={{ marginTop: 10,flexShrink:0 }}>
        <TextField
          ref={searchInput}
          testID="opponent-search"
          size="compact"
          placeholder={mode === 'accounts' ? 'Search their username or name' : 'Search username or name, or type a new name'}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <ScrollView style={{ maxHeight: 320, flexShrink: 1, marginTop: 8, marginHorizontal: -20 }} automaticallyAdjustKeyboardInsets={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        {known.status === 'loading' && <LoadingState inset={false} variant="members" />}
        {known.status === 'error' && <ErrorState local state={known} onRetry={()=>setKnownRetry(value=>value+1)}/>}
        {known.status === 'ready' && (
          <>
            {suggestions.users.length > 0 && <SectionLabel>On OTB</SectionLabel>}
            {suggestions.users.map((user) => (
              <View key={`user:${user.username}`} style={{flexDirection:'row',alignItems:'center'}}><View style={{flex:1}}><ChoiceRow
                label={user.displayName}
                description={formatUsername(user.username)}
                selected={isSameOpponent(selected, user)}
                onPress={() => select(user)}
              /></View><AccountReportAction username={user.username}/></View>
            ))}
            {mode === 'all' && suggestions.players.length > 0 && <SectionLabel>Not on OTB</SectionLabel>}
            {(mode === 'all' ? suggestions.players : []).map((player) => (
              <ChoiceRow
                key={`player:${player.playerId}`}
                label={player.name}
                selected={isSameOpponent(selected, player)}
                onPress={() => select(player)}
              />
            ))}
            {isSearching && <LoadingState variant="members" count={2}/>}
            {search.error && <ErrorState local state={{status:'error',error:search.error,message:search.error.message}} onRetry={()=>setSearchRetry(value=>value+1)}/>}
            {isEmpty && !isSearching && !search.error && (
              <Note>
                {mode === 'accounts' ? (trimmedQuery ? 'No matching OTB accounts found. Try their username.' : 'Search for the account they use on OTB.') : trimmedQuery
                  ? 'No one on OTB matches that. Add them by name below if they aren’t on OTB.'
                  : 'Search for an opponent’s username or name, or type a new name to add someone who isn’t on OTB.'}
              </Note>
            )}
          </>
        )}
      </ScrollView>

      {canAdd && (
        <View style={{ marginTop: 14, gap: 8 }}>
          {addError && (
            <Text variant="detail" tone="loss">
              {addError}
            </Text>
          )}
          <Button
            variant="secondary"
            label={isAdding ? 'Adding…' : `Add “${trimmedQuery}” (not on OTB)`}
            onPress={addPlayer}
            disabled={isAdding}
          />
        </View>
      )}
      </>}
    </BottomSheet>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text variant="eyebrow" tone="muted" style={{ paddingHorizontal: layout.screenGutter, paddingTop: 12, paddingBottom: 4 }}>
      {children.toUpperCase()}
    </Text>
  );
}

function Note({ children, tone = 'muted' }: { children: string; tone?: 'muted' | 'loss' }) {
  return (
    <Text variant="detail" tone={tone} style={{ paddingHorizontal: layout.screenGutter, paddingVertical: 12 }}>
      {children}
    </Text>
  );
}
