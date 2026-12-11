import {getSafetyStatus} from '@/features/moderation/safetyRepository';
import {validateDisplayName} from '@/features/moderation/nameValidation';
import {withQuerySignal} from '@/lib/network/requests';
// Database access for the signed-in user's profile. The `profiles` row is
// created by a database trigger when the auth user is created, so there is
// no insert here.

import { supabase } from '@/lib/supabase/client';
import { getCurrentUserId } from '@/lib/supabase/currentUserId';
import { DataAccessError, toDataAccessError } from '@/lib/supabase/dataErrors';
import type { TableRow, TableUpdate } from '@/lib/supabase/database.types';

import type { Profile, ProfileSettingsUpdate, PublicUser } from './profileTypes';
import { normaliseUsername, toSearchTerm, validateUsername } from './usernames';

const PROFILE_COLUMNS = 'id, player_id, username, display_name, notifications_enabled, ecf_code, fide_id';

type ProfileRow = Pick<
  TableRow<'profiles'>,
  'id' | 'player_id' | 'username' | 'display_name' | 'notifications_enabled' | 'ecf_code' | 'fide_id'
>;

export const USERNAME_TAKEN = 'That username is taken. Try another.';

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    playerId: row.player_id,
    username: row.username ?? '',
    displayName: row.display_name,
    notificationsEnabled: row.notifications_enabled,
    ecfCode: row.ecf_code,
    fideId: row.fide_id,
  };
}

export async function getMyProfile(signal?:AbortSignal): Promise<Profile> {
  const userId = await getCurrentUserId(signal);
  const { data, error } = await withQuerySignal(supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).single(),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t load your profile.');
  const status=await withQuerySignal(supabase.rpc('get_my_onboarding_status'),signal);
  if(status.error)throw toDataAccessError(status.error,'We couldn’t check your required profile information.');
  const safety=await getSafetyStatus(signal);
  return {...toProfile(data),safety,onboarding:status.data as unknown as {birthComplete:boolean;ecfComplete:boolean}};
}

export async function updateMyProfileSettings(update: ProfileSettingsUpdate, expectedUserId?: string): Promise<Profile> {
  const userId = await getCurrentUserId();
  if (expectedUserId && expectedUserId !== userId) throw new DataAccessError('Your account changed. Please try again.');
  const changes: TableUpdate<'profiles'> = {};
  if (update.username !== undefined) {
    const username = normaliseUsername(update.username);
    const problem = validateUsername(username);
    if (problem) throw new DataAccessError(problem);
    changes.username = username;
  }
  if (update.displayName !== undefined) {
    const problem=validateDisplayName(update.displayName ?? '');
    if(problem)throw new DataAccessError(problem);
    changes.display_name=update.displayName!.trim();
  }
  if (update.notificationsEnabled !== undefined) changes.notifications_enabled = update.notificationsEnabled;
  // Callers pass IDs already normalised and checked (chessIds.ts); null clears them.
  if (update.ecfCode !== undefined) changes.ecf_code = update.ecfCode;
  if (update.fideId !== undefined) changes.fide_id = update.fideId;

  if(!Object.keys(changes).length)return getMyProfile();
  const { error } = await supabase.from('profiles').update(changes).eq('id', userId).select(PROFILE_COLUMNS).single();
  if (error) {
    if(error.code==='22023')throw new DataAccessError(error.message,{cause:error});
    if (error.code === '23505' && changes.username) throw new DataAccessError(USERNAME_TAKEN, { cause: error });
    throw toDataAccessError(error, 'We couldn’t save your settings.');
  }
  return getMyProfile();
}

// Other people's profiles aren't readable under RLS, so the two lookups
// below go through database functions (docs/sql/user-directory.sql) that
// expose only `username` and `display_name`.

/**
 * Whether `username` (normalised) is free for the signed-in user. Advisory:
 * the unique constraint is what actually decides when the profile is saved.
 */
export async function isUsernameAvailable(username: string,signal?:AbortSignal): Promise<boolean> {
  const { data, error } = await withQuerySignal(supabase.rpc('is_username_available', { candidate: username }),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t check that username.');
  return data;
}

/**
 * Other app users whose username or display name contains `query`; usernames
 * starting with it come first.
 */
export async function searchUsers(query: string,signal?:AbortSignal): Promise<PublicUser[]> {
  const term = toSearchTerm(query);
  if (!term) return [];
  const { data, error } = await withQuerySignal(supabase.rpc('search_users', { query: term }),signal);
  if (error) throw toDataAccessError(error, 'We couldn’t search for players.');
  const needle = term.toLowerCase();
  return data
    .map((row) => ({ username: row.username, displayName: row.display_name }))
    .sort((a, b) => rank(a, needle) - rank(b, needle) || a.username.localeCompare(b.username));
}

function rank(user: PublicUser, needle: string): number {
  if (user.username === needle) return 0;
  if (user.username.startsWith(needle)) return 1;
  if (user.displayName.toLowerCase().startsWith(needle)) return 2;
  return 3;
}
