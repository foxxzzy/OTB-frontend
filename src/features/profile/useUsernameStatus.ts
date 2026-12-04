import {withDeadline,REQUEST_POLICY} from '@/lib/network/requests';
import { useEffect, useState } from 'react';

import { getErrorMessage } from '@/lib/supabase/dataErrors';

import { isUsernameAvailable } from './profileRepository';
import { normaliseUsername, validateUsername } from './usernames';

export type UsernameStatus =
  | { state: 'empty' }
  | { state: 'unchanged' }
  | { state: 'invalid'; message: string }
  | { state: 'checking' }
  | { state: 'available' }
  | { state: 'taken' }
  | { state: 'error'; message: string };

const CHECK_DELAY_MS = 350;

/**
 * Live feedback for a username being typed: whether it's valid and free.
 * `currentUsername` is the user's own, which is never reported as taken.
 */
export function useUsernameStatus(input: string, currentUsername: string): UsernameStatus {
  const username = normaliseUsername(input);
  const problem = username ? validateUsername(username) : null;
  const needsCheck = Boolean(username) && !problem && username !== currentUsername;
  const [checked, setChecked] = useState<{ username: string; status: UsernameStatus } | null>(null);

  useEffect(() => {
    if (!needsCheck) return;
    let isCurrent = true;const controller=new AbortController();
    const timer = setTimeout(() => {
      withDeadline(signal=>isUsernameAvailable(username,signal),REQUEST_POLICY.readDeadlineMs,controller.signal)
        .then((available) => isCurrent && setChecked({ username, status: { state: available ? 'available' : 'taken' } }))
        .catch(
          (error) =>
            isCurrent &&
            setChecked({ username, status: { state: 'error', message: getErrorMessage(error, 'We couldn’t check that username.') } }),
        );
    }, CHECK_DELAY_MS);
    return () => {
      isCurrent = false;controller.abort();
      clearTimeout(timer);
    };
  }, [needsCheck, username]);

  if (!username) return { state: 'empty' };
  if (problem) return { state: 'invalid', message: problem };
  if (username === currentUsername) return { state: 'unchanged' };
  return checked?.username === username ? checked.status : { state: 'checking' };
}
