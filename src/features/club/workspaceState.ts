import type { ClubSummary } from './clubApiTypes';

export type AppMode = 'user' | 'club';
export type WorkspaceState = { userId: string | null; mode: AppMode; clubId: string | null; personalTab?: 'Home' | 'Club' };
export const INITIAL_WORKSPACE: WorkspaceState = { userId: null, mode: 'user', clubId: null };

export function scopeWorkspace(state: WorkspaceState, userId: string | null): WorkspaceState {
  if (state.userId === userId) return state;
  if (!userId) return INITIAL_WORKSPACE;
  return { userId, mode: state.userId === null ? state.mode : 'user', clubId: null };
}

export function canManageClub(club: Pick<ClubSummary, 'role' | 'status'>): boolean {
  return club.status === 'approved' && (club.role === 'owner' || club.role === 'admin');
}

export function changeWorkspace(state: WorkspaceState, userId: string | null, mode: AppMode, clubId?: string | null): WorkspaceState {
  const scoped = scopeWorkspace(state, userId);
  return { ...scoped, userId, mode, clubId: clubId === undefined ? scoped.clubId : clubId,
    ...(scoped.mode === 'club' && mode === 'user' ? { personalTab: 'Club' as const } : {}) };
}
