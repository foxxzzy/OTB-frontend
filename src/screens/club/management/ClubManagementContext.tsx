import { createContext, useContext } from 'react';
import type { ClubSummary } from '@/features/club/clubApiTypes';

export const ClubManagementContext = createContext<{
  club: ClubSummary; choices: ClubSummary[]; reloadClubs: () => Promise<void>;
} | null>(null);

export function useManagedClub() {
  const value = useContext(ClubManagementContext);
  if (!value) throw new Error('Club management requires a selected club');
  return value;
}
