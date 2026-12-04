import {withQuerySignal} from '@/lib/network/requests';
// Database access for players. The app only creates and renames *manual*
// players (no ECF code or FIDE ID); identified players are maintained by
// trusted backend logic, and RLS rejects frontend changes to them.

import { supabase } from '@/lib/supabase/client';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import { DataAccessError, toDataAccessError } from '@/lib/supabase/dataErrors';
import type { TableRow } from '@/lib/supabase/database.types';

import type { OpponentChoice } from './opponentChoice';
import type { Player } from './playerTypes';

export const PLAYER_COLUMNS = 'id, name, ecf_code, fide_id, created_by';

type PlayerRow = Pick<TableRow<'players'>, 'id' | 'name' | 'ecf_code' | 'fide_id' | 'created_by'>;

export function toPlayer(row: PlayerRow): Player {
  return { id: row.id, name: row.name, ecfCode: row.ecf_code, fideId: row.fide_id, createdBy: row.created_by };
}

function validName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new DataAccessError('Enter the player’s name.');
  return trimmed;
}

export async function getPlayer(playerId: string,signal?:AbortSignal): Promise<Player | null> {
  const { data, error } = await withQuerySignal(supabase.from('players').select(PLAYER_COLUMNS).eq('id', playerId).maybeSingle(),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load this player.');
  return data ? toPlayer(data) : null;
}

/**
 * Opponents the user can pick again: app users they have played (by
 * username), everyone else they have played, and manual players they entered
 * but haven't used yet. Player rows already used for an app user are listed
 * as that user only. Sorted by name.
 */
export async function listMyOpponentChoices(signal?:AbortSignal): Promise<OpponentChoice[]> {
  const userId = await getCurrentUserId(signal);
  const [created, played] = await Promise.all([
    withQuerySignal(supabase.from('players').select(PLAYER_COLUMNS).eq('created_by', userId),signal),
    withQuerySignal(supabase
      .from('games')
      .select(`username, opponent:players!inner(${PLAYER_COLUMNS}), opponent_user:profiles!games_username_fkey(username, display_name)`)
      .eq('owner_id', userId),signal),
  ]);
  if (created.error) throw toDataAccessError(created.error, 'We couldn’t load your opponents.');
  if (played.error) throw toDataAccessError(played.error, 'We couldn’t load your opponents.');

  const users = new Map<string, OpponentChoice>();
  const players = new Map<string, OpponentChoice>();
  const userPlayerIds = new Set<string>();
  const accounts = played.data.some(row => row.username) ? await listMyOpponentAccounts(signal) : [];
  const accountNames = new Map(accounts.map(account => [account.username, account.display_name]));
  for (const row of played.data) {
    if (!row.username) continue;
    userPlayerIds.add(row.opponent.id);
    users.set(row.username, {
      kind: 'user',
      username: row.username,
      displayName: accountNames.get(row.username) ?? row.opponent_user?.display_name ?? row.opponent.name,
      playerId: row.opponent.id,
    });
  }
  for (const row of [...created.data, ...played.data.map((game) => game.opponent)]) {
    if (!userPlayerIds.has(row.id)) players.set(row.id, { kind: 'player', playerId: row.id, name: row.name });
  }
  return [...users.values(), ...players.values()].sort((a, b) => choiceName(a).localeCompare(choiceName(b)));
}

const choiceName = (choice: OpponentChoice) => (choice.kind === 'user' ? choice.displayName : choice.name);

/** Current directory names only; this does not expose another user's profile/settings. */
export async function listMyOpponentAccounts(signal?:AbortSignal) {
  const { data, error } = await withQuerySignal(supabase.rpc('get_own_opponent_accounts'),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load your opponents’ accounts.');
  return data;
}

/** Associate all our recordings against a manual opponent; keep every game/player ID. */
export async function linkManualOpponent(playerId: string, username: string): Promise<number> {
  const { data, error } = await supabase.rpc('link_manual_opponent', { p_player: playerId, p_username: username });
  if (error) throw toDataAccessError(error, error.message || 'We couldn’t link this opponent.');
  return data;
}

export async function createManualPlayer(name: string): Promise<Player> {
  const userId = await getCurrentUserId();
  const { data, error } = await supabase
    .from('players')
    .insert({ name: validName(name), created_by: userId })
    .select(PLAYER_COLUMNS)
    .single();
  if (error) throw toDataAccessError(error, 'We couldn’t add this player.');
  return toPlayer(data);
}

export async function renameManualPlayer(playerId: string, name: string): Promise<Player> {
  const { data, error } = await supabase
    .from('players')
    .update({ name: validName(name) })
    .eq('id', playerId)
    .is('ecf_code', null)
    .is('fide_id', null)
    .select(PLAYER_COLUMNS)
    .maybeSingle();
  if (error) throw toDataAccessError(error, 'We couldn’t rename this player.');
  // No row back means RLS (or the identity filters) excluded it.
  if (!data) throw new DataAccessError('Only players you added yourself can be renamed.');
  return toPlayer(data);
}
