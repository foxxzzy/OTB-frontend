import { useContext } from 'react';
import {useRequestIssue} from '@/lib/async/RequestScope';

import { useAuth } from '@/features/auth/useAuth';

import { ProfileContext, type ProfileContextValue } from './ProfileProvider';
import type { Profile } from './profileTypes';

export function useProfile(): ProfileContextValue {
  const context = useContext(ProfileContext);
  if (!context) throw new Error('useProfile must be used inside ProfileProvider');
  useRequestIssue(context.state,context.reload);
  return context;
}

/** The profile when loaded, otherwise null (while loading or on error). */
export function useLoadedProfile(): Profile | null {
  const { state } = useProfile();
  return state.status === 'ready' ? state.profile : null;
}

/**
 * The name to show for the signed-in user: their chosen display name,
 * otherwise their email address, otherwise "You".
 */
export function useDisplayName(): string {
  const profile = useLoadedProfile();
  const { state } = useAuth();
  const email = state.status === 'signedIn' ? state.user.email : undefined;
  return profile?.displayName || email || 'You';
}
