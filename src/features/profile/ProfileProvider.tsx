// Holds the signed-in user's profile for the whole app.
//
// Many screens show profile values (name, privacy, notifications) and the
// navigator sends users without a display name to profile set-up, so the
// profile is loaded once per session here rather than separately by each
// screen.
// It follows the auth state: loaded on sign-in, cleared on sign-out.

import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import {subscribeConnectivity} from '@/lib/network/connectivity';
import {AppError,normaliseError} from '@/lib/network/errors';
import {withDeadline,REQUEST_POLICY} from '@/lib/network/requests';

import { useAuth } from '@/features/auth/useAuth';
import { getErrorMessage } from '@/lib/supabase/dataErrors';
import { getMyEcfSummary, getMyEcfHistory } from '@/features/ecf/ecfRepository';
import type { EcfState } from '@/features/ecf/ecfTypes';

import { getMyProfile } from './profileRepository';
import { saveProfileSettings } from './profileSettingsService';
import type { Profile, ProfileSettingsUpdate } from './profileTypes';

export type ProfileState =
  | { status: 'signedOut' }
  | { status: 'loading' }
  | { status: 'error'; message: string;error?:AppError }
  | { status: 'ready'; profile: Profile;refreshError?:AppError };

export type ProfileUpdateResult = { ok: true; profile: Profile } | { ok: false; message: string };

export interface ProfileContextValue {
  state: ProfileState;
  reload: () => Promise<void>;
  updateSettings: (update: ProfileSettingsUpdate) => Promise<ProfileUpdateResult>;
  ecfState: EcfState;
  reloadEcf: (force?: boolean,ignoreCache?:boolean) => Promise<void>;
}

export const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { state: authState } = useAuth();
  const userId = authState.status === 'signedIn' ? authState.user.id : null;
  const [state, setState] = useState<ProfileState>({ status: 'signedOut' });
  const activeUserId = useRef(userId);
  activeUserId.current = userId;
  const profile = state.status === 'ready' && state.profile.id === userId ? state.profile : null;
  const scope = profile && profile.safety?.rulesAccepted!==false && profile.safety?.suspended!==true ? `${profile.id}:${profile.playerId ?? ''}` : null;
  const activeScope = useRef(scope);
  activeScope.current = scope;
  const [scopedEcf, setScopedEcf] = useState<{ scope: string; state: EcfState } | null>(null);
  const lastEcfFetch = useRef<{ scope: string; at: number } | null>(null);
  const pendingEcf = useRef<{ scope: string; promise: Promise<void> } | null>(null);
  const ecfRequestId = useRef(0);
  const profileRequest=useRef<{userId:string;promise:Promise<void>;controller:AbortController}|null>(null);
  const ecfController=useRef<AbortController|null>(null);
  const ecfState: EcfState = scopedEcf?.scope === scope ? scopedEcf.state
    : profile?.playerId ? { status: 'loading' } : { status: 'unlinked' };

  const reload = useCallback(async () => {
    if (!userId) return;
    if(profileRequest.current?.userId===userId)return profileRequest.current.promise;
    profileRequest.current?.controller.abort(new AppError('cancelled'));
    const controller=new AbortController();
    setState((current) => (current.status === 'ready' ? current : { status: 'loading' }));
    const promise=(async()=>{try {
      const loaded = await withDeadline(signal=>getMyProfile(signal),REQUEST_POLICY.readDeadlineMs,controller.signal);
      if (activeUserId.current === userId) setState({ status: 'ready', profile: loaded });
    } catch (error) {
      const failure=normaliseError(error,'We couldn’t load your profile.');
      if (activeUserId.current === userId && failure.kind!=='cancelled') setState(current=>current.status==='ready' && current.profile.id===userId
        ? {...current,refreshError:failure}:{status:'error',message:failure.message,error:failure});
    }finally{if(profileRequest.current?.controller===controller)profileRequest.current=null;}})();
    profileRequest.current={userId,promise,controller};
    return promise;
  }, [userId]);

  useEffect(() => {
    if (userId) reload();
    else {
      setState({ status: 'signedOut' });
      setScopedEcf(null);
      lastEcfFetch.current = null;
      pendingEcf.current = null;
      ecfRequestId.current += 1;
    }
    return()=>{profileRequest.current?.controller.abort(new AppError('cancelled'));profileRequest.current=null;ecfController.current?.abort(new AppError('cancelled'));ecfRequestId.current++;};
  }, [userId, reload]);

  const reloadEcf = useCallback(async (force = false,ignoreCache=false) => {
    if (!scope || !profile?.playerId) return;
    if (!force && !ignoreCache && lastEcfFetch.current?.scope === scope && Date.now() - lastEcfFetch.current.at < 60_000) return;
    if (pendingEcf.current?.scope === scope) return pendingEcf.current.promise;
    if (force) setScopedEcf(current => current?.scope === scope && current.state.status === 'ready'
      ? current : { scope, state: { status: 'loading' } });
    const requestId = ++ecfRequestId.current;
    ecfController.current?.abort(new AppError('cancelled'));const controller=new AbortController();ecfController.current=controller;
    const promise = (async () => {
      try {
        const summary = await withDeadline(signal=>getMyEcfSummary(force,signal),force?REQUEST_POLICY.writeAttemptMs:REQUEST_POLICY.readDeadlineMs,controller.signal);
        if (activeScope.current !== scope || requestId !== ecfRequestId.current) return;
        setScopedEcf({ scope, state: summary ? { status: 'ready', summary } : { status: 'unlinked' } });
        lastEcfFetch.current = { scope, at: Date.now() };
      } catch (error) {
        const failure=normaliseError(error,'We couldn’t load your ECF rating.');if(failure.kind==='cancelled')return;
        if (activeScope.current === scope && requestId === ecfRequestId.current) {
          const message = failure.message;
          setScopedEcf(current => current?.scope === scope && current.state.status === 'ready'
            ? { scope, state: { status: 'ready', summary: { ...current.state.summary, syncError: message },refreshError:failure } }
            : { scope, state: { status: 'error', message,error:failure } });
        }
      }
    })();
    pendingEcf.current = { scope, promise };
    try { await promise; } finally {
      if (pendingEcf.current?.promise === promise) pendingEcf.current = null;
    }
  }, [scope, profile?.playerId]);

  useEffect(()=>subscribeConnectivity(status=>{if(status==='online'){void reload();void reloadEcf(false,true);}}),[reload,reloadEcf]);

  useEffect(() => {
    if (!scope || ecfState.status !== 'ready') return;
    const pending = ecfState.summary.syncStatus
      ? ecfState.summary.syncStatus === 'queued' || ecfState.summary.syncStatus === 'running'
      : !ecfState.summary.historyComplete && ecfState.summary.historySync !== 'failed';
    if (!pending) return;
    let cancelled = false;
    let polling = false;
    const controller=new AbortController();
    const requestId = ecfRequestId.current;
    const timer = setInterval(async () => {
      if (polling || AppState.currentState === 'background' || AppState.currentState === 'inactive') return;
      polling = true;
      try {
        const history = await getMyEcfHistory(controller.signal);
        if (cancelled || activeScope.current !== scope || requestId !== ecfRequestId.current) return;
        setScopedEcf(current => current?.scope === scope && current.state.status === 'ready'
          ? { scope, state: { status: 'ready', summary: { ...current.state.summary, ...history } } } : current);
      } catch(error) {
        const failure=normaliseError(error);
        if(!cancelled && failure.kind!=='cancelled' && activeScope.current===scope && requestId===ecfRequestId.current)
          setScopedEcf(current=>current?.scope===scope && current.state.status==='ready'?{scope,state:{...current.state,refreshError:failure}}:current);
      } finally { polling = false; }
    }, 30_000);
    return () => { cancelled = true; controller.abort(new AppError('cancelled'));clearInterval(timer); };
  }, [scope, ecfState]);

  const updateSettings = useCallback(async (update: ProfileSettingsUpdate): Promise<ProfileUpdateResult> => {
    if (!profile) return { ok: false, message: 'We couldn’t load your profile. Please try again.' };
    try {
      const saved = await saveProfileSettings(update, profile);
      if (activeUserId.current !== profile.id) return { ok: false, message: 'Your account changed. Please try again.' };
      setState({ status: 'ready', profile: saved.profile });
      if (saved.ecf !== undefined) {
        ecfRequestId.current += 1;
        pendingEcf.current = null;
        const savedScope = `${saved.profile.id}:${saved.profile.playerId ?? ''}`;
        setScopedEcf({ scope: savedScope, state: saved.ecf ? { status: 'ready', summary: saved.ecf } : { status: 'unlinked' } });
        lastEcfFetch.current = { scope: savedScope, at: Date.now() };
      }
      return { ok: true, profile: saved.profile };
    } catch (error) {
      if (update.ecfCode !== undefined) await reload();
      return { ok: false, message: getErrorMessage(error, 'We couldn’t save your settings.') };
    }
  }, [profile, reload]);

  const visibleState: ProfileState = !userId ? { status: 'signedOut' }
    : state.status === 'ready' && state.profile.id !== userId ? { status: 'loading' } : state;
  const value = useMemo(() => ({ state: visibleState, reload, updateSettings, ecfState, reloadEcf }),
    [visibleState, reload, updateSettings, ecfState, reloadEcf]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}
