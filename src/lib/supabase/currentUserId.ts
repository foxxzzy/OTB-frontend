import { supabase } from './client';
import { DataAccessError } from './dataErrors';
import {normaliseError} from '@/lib/network/errors';
import {abortable,withDeadline,REQUEST_POLICY} from '@/lib/network/requests';

/**
 * The signed-in user's id, taken from the Supabase session rather than from
 * the UI. Repositories use it for ownership columns (`owner_id`,
 * `created_by`); RLS enforces the same rule on the server.
 */
export async function getCurrentUserId(signal?:AbortSignal): Promise<string> {
  const { data,error } = await withDeadline(child=>abortable(supabase.auth.getSession(),child),REQUEST_POLICY.readDeadlineMs,signal);
  if(error)throw normaliseError(error);
  const userId = data.session?.user.id;
  if (!userId) throw new DataAccessError('You’re signed out. Sign in and try again.',{kind:'auth'});
  return userId;
}
