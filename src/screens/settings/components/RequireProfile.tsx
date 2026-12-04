import {ErrorState} from '@/components/ui/RequestFeedback';
import type { ReactNode } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import type { Profile } from '@/features/profile/profileTypes';
import { useProfile } from '@/features/profile/useProfile';

/** Renders its children once the profile has loaded; loading/error otherwise. */
export function RequireProfile({ children }: { children: (profile: Profile) => ReactNode }) {
  const { state, reload } = useProfile();
  if (state.status === 'ready') return <>{children(state.profile)}</>;
  if (state.status === 'error') {
    return <ErrorState title="Couldn’t load your settings" state={state} onRetry={reload}/>;
  }
  return <LoadingState variant="form" />;
}
