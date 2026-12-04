import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { INITIAL_WORKSPACE, scopeWorkspace, changeWorkspace, type AppMode, type WorkspaceState } from './workspaceState';

type WorkspaceContextValue = { mode: AppMode; clubId: string | null; personalTab?: 'Home' | 'Club'; switchMode: (mode: AppMode, clubId?: string) => void; selectClub: (clubId: string | null) => void };
export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { state: auth } = useAuth();
  const userId = auth.status === 'signedIn' ? auth.user.id : null;
  const [workspace, setWorkspace] = useState<WorkspaceState>(INITIAL_WORKSPACE);
  const visible = scopeWorkspace(workspace, userId);
  useEffect(() => { setWorkspace(current => scopeWorkspace(current, userId)); }, [userId]);
  const switchMode = useCallback((mode: AppMode, clubId?: string) => {
    setWorkspace(current => changeWorkspace(current, userId, mode, clubId));
  }, [userId]);
  const selectClub = useCallback((clubId: string | null) => setWorkspace(current => changeWorkspace(current, userId, 'club', clubId)), [userId]);
  const value = useMemo(() => ({ mode: visible.mode, clubId: visible.clubId, personalTab: visible.personalTab ?? 'Home', switchMode, selectClub }), [visible.mode, visible.clubId, visible.personalTab, switchMode, selectClub]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return context;
}
