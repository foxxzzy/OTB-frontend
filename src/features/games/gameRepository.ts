import {randomUUID} from 'expo-crypto';
import {withQuerySignal} from '@/lib/network/requests';
// Database access for the signed-in user's games. The owner is always the
// session user (never an id supplied by the UI); RLS enforces the same.
// Games added by hand (the MVP's only way to add a game) are inserted here
// with their moves; scanned games will be created by the Rust service
// (gameService.ts) once scanning launches.

import type { OpponentChoice } from '@/features/players/opponentChoice';
import { createManualPlayer, listMyOpponentAccounts, toPlayer, PLAYER_COLUMNS } from '@/features/players/playerRepository';
import { supabase } from '@/lib/supabase/client';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import { DataAccessError, toDataAccessError } from '@/lib/supabase/dataErrors';
import type { TableInsert, TableRow, ViewRow } from '@/lib/supabase/database.types';

import { toFinalMoves } from './finalMoves';
import type { Game, GameInput } from './gameTypes';
import type { GameRecord } from './gameStats';

// The scan is only readable by its owner, so `scan` is null for other
// people's games; it just provides the scoresheet page count.
// `opponent_user` is the opponent's profile when they are an app user; it is
// null if RLS hides it, and the player row's name is shown instead.
const GAME_SELECT = `id, colour, result, played_on, event_id, event_name, round, time_control, rating_system,
  player_rating, opponent_rating, eco, moves, scan_id, username, ecf_result_id,
  opponent:players!inner(${PLAYER_COLUMNS}),
  opponent_user:profiles!games_username_fkey(username, display_name),
  scan:scans(page_paths)` as const;

type GameRow = Omit<TableRow<'games'>, 'owner_id' | 'opponent_id' | 'source_revision'> & {
  opponent: Pick<TableRow<'players'>, 'id' | 'name' | 'ecf_code' | 'fide_id' | 'created_by'>;
  opponent_user: Pick<TableRow<'profiles'>, 'username' | 'display_name'> | null;
  scan: Pick<TableRow<'scans'>, 'page_paths'> | null;
};

function toGame(row: GameRow, accountNames?: Map<string, string>): Game {
  const opponent = toPlayer(row.opponent);
  const userName = row.username ? accountNames?.get(row.username) ?? row.opponent_user?.display_name : null;
  return {
    ecfResultId:row.ecf_result_id ?? null,
    id: row.id,
    opponent: userName ? { ...opponent, name: userName } : opponent,
    opponentUsername: row.username,
    colour: row.colour,
    result: row.result,
    playedOn: row.played_on,
    eventId: row.event_id,
    eventName: row.event_name,
    round: row.round,
    timeControl: row.time_control,
    ratingSystem: row.rating_system,
    playerRating: row.player_rating,
    opponentRating: row.opponent_rating,
    eco: row.eco,
    moves: row.moves,
    scanId: row.scan_id,
    scoresheetPageCount: row.scan?.page_paths.length ?? 0,
  };
}

async function toGames(rows: GameRow[],signal?:AbortSignal): Promise<Game[]> {
  const accounts = rows.some(row => row.username) ? await listMyOpponentAccounts(signal) : [];
  const names = new Map(accounts.map(account => [account.username, account.display_name]));
  return rows.map(row => toGame(row, names));
}

type GameColumns = Omit<TableInsert<'games'>, 'owner_id' | 'opponent_id' | 'username'>;

function toColumns(input: GameInput): GameColumns {
  return {
    colour: input.colour,
    result: input.result,
    played_on: input.playedOn,
    event_name: input.eventName,
    round: input.round,
    time_control: input.timeControl,
    rating_system: input.ratingSystem,
    player_rating: input.playerRating,
    opponent_rating: input.opponentRating,
    ...(input.eco !== undefined && { eco: input.eco }),
  };
}

/**
 * `opponent_id` and `username` for the chosen opponent. An app user gets the
 * player row already used for them in the owner's games, or a new manual
 * player named after them the first time they are played.
 */
async function resolveOpponent(userId: string, opponent: OpponentChoice): Promise<Pick<TableInsert<'games'>, 'opponent_id' | 'username'>> {
  if (opponent.kind === 'player') return { opponent_id: opponent.playerId, username: null };
  if (opponent.playerId) return { opponent_id: opponent.playerId, username: opponent.username };

  const { data, error } = await supabase
    .from('games')
    .select('opponent_id')
    .eq('owner_id', userId)
    .eq('username', opponent.username)
    .limit(1);
  if (error) throw toDataAccessError(error, 'We couldn’t save this game.');
  const opponentId = data[0]?.opponent_id ?? (await createManualPlayer(opponent.displayName)).id;
  return { opponent_id: opponentId, username: opponent.username };
}

/** The user's games, newest first. */
export async function listMyGames(signal?:AbortSignal): Promise<Game[]> {
  const userId = await getCurrentUserId(signal);
  const games: GameRow[] = [];
  for (let offset = 0;; offset += 500) {
    const { data, error } = await withQuerySignal(supabase
      .from('games')
      .select(GAME_SELECT)
      .eq('owner_id', userId)
      .order('played_on', { ascending: false })
      .order('id').range(offset, offset + 499),signal);
    if (error) throw toDataAccessError(error, 'We couldn’t load your games.');
    games.push(...data);
    if (data.length < 500) return toGames(games,signal);
  }
}

/** The user's games against one opponent, newest first. */
export async function listMyGamesAgainst(opponentId: string,signal?:AbortSignal): Promise<Game[]> {
  const userId = await getCurrentUserId(signal);
  const account = await withQuerySignal(supabase.from('games').select('username').eq('owner_id', userId)
    .eq('opponent_id', opponentId).not('username', 'is', null).limit(1).maybeSingle(),signal);
  if (account.error) throw toDataAccessError(account.error, 'We couldn’t load this opponent’s account.');
  const games: GameRow[] = [];
  for (let offset = 0;; offset += 500) {
    const query = supabase.from('games').select(GAME_SELECT).eq('owner_id', userId);
    const { data, error } = await withQuerySignal((account.data?.username
      // Quote filter values so account/route data cannot inject PostgREST filter syntax.
      ? query.or(`opponent_id.eq.${JSON.stringify(opponentId)},username.eq.${JSON.stringify(account.data.username)}`)
      : query.eq('opponent_id', opponentId))
      .order('played_on', { ascending: false }).order('id').range(offset, offset + 499),signal);
    if (error) throw toDataAccessError(error, 'We couldn’t load your games against this player.');
    games.push(...data);
    if (data.length < 500) return toGames(games,signal);
  }
}

/** Null when the game doesn't exist or RLS hides it. */
export async function getMyGame(gameId: string,signal?:AbortSignal): Promise<Game | null> {
  const userId = await getCurrentUserId(signal);
  const { data, error } = await withQuerySignal(supabase.from('games').select(GAME_SELECT).eq('id', gameId).eq('owner_id', userId).maybeSingle(),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load this game.');
  return data ? (await toGames([data],signal))[0] ?? null : null;
}

/**
 * Adds a game entered by hand. With moves, `eco` is derived from them
 * (finalMoves.ts); without, a hand-entered ECO is kept.
 */
export async function insertGame(input: GameInput, moves: string[], saveId=randomUUID()): Promise<Game> {
  const userId = await getCurrentUserId();
  const finalMoves = toFinalMoves(moves);
  if(input.ecfResultId){
    const saved=await supabase.rpc('save_ecf_recorded_game',{p_result:input.ecfResultId,p_details:{...toColumns(input),...(await resolveOpponent(userId,input.opponent)),eco:finalMoves.eco},p_moves:finalMoves.moves,p_confirm_conflict:input.confirmEcfConflict ?? false});
    if(saved.error)throw toDataAccessError(saved.error,saved.error.message || 'Couldn’t attach your game.');
    const game=await getMyGame(saved.data);if(!game)throw new DataAccessError('Couldn’t load the saved game.');return game;
  }
  const { data, error } = await supabase
    .from('games')
    .insert({
      ...toColumns(input),
      ...(await resolveOpponent(userId, input.opponent)),
      id:saveId,
      owner_id: userId,
      moves: finalMoves.moves,
      eco: moves.length > 0 ? finalMoves.eco : (input.eco ?? null),
    })
    .select(GAME_SELECT)
    .single();
  if(error?.code==='23505'){const existing=await getMyGame(saveId);if(existing)return existing;}
  if (error) throw toDataAccessError(error, 'We couldn’t save this game.');
  return toGame(data);
}

/** Updates the game's details; its moves and scan link are left unchanged. */
export async function updateGame(gameId: string, input: GameInput): Promise<Game> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('games')
    .update({ ...toColumns(input), ...(await resolveOpponent(userId, input.opponent)) })
    .eq('id', gameId)
    .eq('owner_id', userId)
    .select(GAME_SELECT)
    .maybeSingle();
  if (error) throw toDataAccessError(error, 'We couldn’t save this game.');
  if (!data) throw new DataAccessError('Only your own games can be edited.');
  return toGame(data);
}

/**
 * Replaces the game's moves with its final, confirmed moves (from a pasted
 * PGN) and recomputes `eco` from them.
 */
export async function setGameMoves(gameId: string, moves: string[]): Promise<Game> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('games')
    .update(toFinalMoves(moves))
    .eq('id', gameId)
    .eq('owner_id', userId)
    .select(GAME_SELECT)
    .maybeSingle();
  if (error) throw toDataAccessError(error, 'We couldn’t save these moves.');
  if (!data) throw new DataAccessError('Only your own games can be edited.');
  return toGame(data);
}

export async function deleteGame(gameId: string): Promise<void> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase.from('games').delete().eq('id', gameId).eq('owner_id', userId).select('id');
  if (error) throw toDataAccessError(error, 'We couldn’t delete this game.');
  // RLS turns a forbidden delete into "nothing deleted" rather than an error.
  if (data.length === 0) throw new DataAccessError('Only your own games can be deleted.');
}

/** Our head-to-head totals, including local opponents linked to the same account. */
export async function getMyRecordAgainst(opponentId: string,signal?:AbortSignal): Promise<(GameRecord & { latestPlayedOn: string }) | null> {
  const { data, error } = await withQuerySignal(supabase
    .rpc('get_own_opponent_record', { p_opponent_id: opponentId })
    .maybeSingle(),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load your record against this player.');
  return data ? toRecord(data) : null;
}

function toRecord(row: Pick<ViewRow<'opponent_records'>, 'games' | 'wins' | 'draws' | 'losses' | 'latest_played_on'>) {
  return { games: row.games, wins: row.wins, draws: row.draws, losses: row.losses, latestPlayedOn: row.latest_played_on };
}
