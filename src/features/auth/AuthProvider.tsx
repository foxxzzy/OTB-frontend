import {runBeforeSignOut} from './signOutHooks';
import {deleteOwnAccount} from './accountDeletion';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
// The single source of authentication state for the app.
//
// Only this provider subscribes to Supabase auth events. Screens read state
// through `useAuth()` and call its actions; they never navigate on success.
// The root navigator derives which screens exist from `state`, so signing in
// or out anywhere (including a token expiring) moves the user to the right
// flow automatically.

import * as Linking from 'expo-linking';
import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {AppError,normaliseError} from '@/lib/network/errors';
import {abortable,withDeadline,REQUEST_POLICY} from '@/lib/network/requests';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase/client';

import { getAuthErrorMessage, getUnexpectedErrorMessage,reportSignUpFailure } from './authErrors';
import { authRedirectUrl, parseAuthCallback, RESET_PASSWORD_PATH } from './authLinks';
import type {
  AuthActionResult,
  AuthContextValue,
  AuthLinkNotice,
  AuthState,
  EmailPasswordCredentials,
  SignUpResult,
} from './authTypes';

const LINK_FAILED = 'That link didn’t work. It may have expired or already been used.';

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'initialising' });
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  const [linkNotice, setLinkNotice] = useState<AuthLinkNotice | null>(null);
  const currentActor=useRef<string|null>(null);
  const restoring=useRef<Promise<void>|null>(null);
  const restoreController=useRef<AbortController|null>(null);const restoreVersion=useRef(0);const mounted=useRef(true);
  const retryInitialise=useCallback(()=>{
    if(restoring.current)return restoring.current;
    setState({status:'initialising'});
    const controller=new AbortController();restoreController.current=controller;const version=++restoreVersion.current;
    const pending=(async()=>{try{
      const {data,error}=await withDeadline(signal=>abortable(supabase.auth.getSession(),signal),REQUEST_POLICY.readDeadlineMs,controller.signal);
      if(!mounted.current || version!==restoreVersion.current)return;
      if(error)throw error;
      const session=data.session;currentActor.current=session?.user.id??null;setState(session?{status:'signedIn',session,user:session.user}:{status:'signedOut'});
    }catch(error){if(mounted.current && version===restoreVersion.current && normaliseError(error).kind!=='cancelled')setState({status:'initialising',error:normaliseError(error)});}
    finally{restoring.current=null;}})();
    restoring.current=pending;return pending;
  },[]);

  useEffect(() => {
    mounted.current=true;
    const deadline=setTimeout(()=>setState(current=>current.status==='initialising'?{status:'initialising',error:new AppError('timeout')}:current),REQUEST_POLICY.readDeadlineMs);
    // Supabase emits INITIAL_SESSION once it has restored (and if needed
    // refreshed) the session saved on the device, so the first event ends
    // the `initialising` state. Rendering navigation before that would flash
    // the signed-out screens for users who are actually signed in.
    //
    // The callback must stay synchronous: awaiting other supabase calls
    // inside it can deadlock the auth client.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      currentActor.current=session?.user.id??null;
      clearTimeout(deadline);restoreVersion.current++;restoreController.current?.abort();
      setState(session ? { status: 'signedIn', session, user: session.user } : { status: 'signedOut' });
      // Emitted when a PKCE reset link is exchanged for a session.
      if (event === 'PASSWORD_RECOVERY') setIsRecoveringPassword(true);
      if (event === 'SIGNED_OUT') setIsRecoveringPassword(false);
    });
    return () => {mounted.current=false;restoreVersion.current++;restoreController.current?.abort();clearTimeout(deadline);data.subscription.unsubscribe();};
  }, []);

  // Only an expected callback with a code bound to this device may start a session.
  useEffect(() => {
    const handled = new Set<string>();
    const handleUrl = async (url: string | null) => {
      const callback = url ? parseAuthCallback(url) : null;
      if (!callback || !url || handled.has(url)) return;
      handled.add(url);
      clearCallbackFromBrowserUrl();
      try {
        if (callback.kind === 'error') {
          setLinkNotice({ tone: 'error', message: LINK_FAILED + ' Request a new link on this device.' });
        } else if (callback.kind === 'code') {
          const { error } = await supabase.auth.exchangeCodeForSession(callback.code);
          if (error) setLinkNotice({ tone: 'error', message: getAuthErrorMessage(error) });
        }
      } catch {
        setLinkNotice({ tone: 'error', message: LINK_FAILED });
      }
    };

    void Linking.getInitialURL().then(handleUrl);
    const subscription = Linking.addEventListener('url', ({ url }) => void handleUrl(url));
    return () => subscription.remove();
  }, []);

  const signIn = useCallback(async ({ email, password }: EmailPasswordCredentials): Promise<AuthActionResult> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { ok: false, message: getAuthErrorMessage(error) } : { ok: true };
    } catch(error) {
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  // The `profiles` row is created by a database trigger on auth.users; the
  // app must not insert it.
  const signUp = useCallback(async ({ email, password }: EmailPasswordCredentials): Promise<SignUpResult> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: authRedirectUrl() },
      });
      if (error) {reportSignUpFailure(error);return { ok: false, message: getAuthErrorMessage(error) };}
      return { ok: true, needsEmailConfirmation: data.session === null };
    } catch(error) {
      reportSignUpFailure(error);
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    try {
      // `local` ends this device's session only; the default (`global`)
      // would sign the user out on every device.
      await runBeforeSignOut();
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      return error ? { ok: false, message: getAuthErrorMessage(error) } : { ok: true };
    } catch(error) {
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  const deletion=useRef<{owner:string;promise:Promise<AuthActionResult>}|null>(null);
  const deleteAccount=useCallback((password:string,confirmation:string):Promise<AuthActionResult>=>{
    if(state.status!=='signedIn')return Promise.resolve({ok:false,message:'Please sign in again.'});
    const owner=state.user.id;
    if(deletion.current?.owner===owner)return deletion.current.promise;
    const promise=(async():Promise<AuthActionResult>=>{
      try{
        await deleteOwnAccount(owner,password,confirmation);
        // A late response must not sign a different account out. Logout is
        // local cleanup: a confirmed server deletion must not be replayed.
        if(currentActor.current===owner){
          await runBeforeSignOut();
          // Cleanup hooks can be asynchronous; check again before touching
          // the auth client's current session.
          if(currentActor.current!==owner)return {ok:true};
          await supabase.auth.signOut({scope:'local'}).catch(()=>{});
          if(currentActor.current===owner)currentActor.current=null;
          if(!currentActor.current)setIsRecoveringPassword(false);
          setState(current=>current.status==='signedIn'&&current.user.id===owner?{status:'signedOut'}:current);
        }
        return {ok:true};
      }catch(error){return {ok:false,message:getErrorMessage(error,'We couldn’t finish deleting your account. Please try again.')};}
      finally{if(deletion.current?.owner===owner)deletion.current=null;}
    })();
    deletion.current={owner,promise};return promise;
  },[state]);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirectUrl(RESET_PASSWORD_PATH) });
      return error ? { ok: false, message: getAuthErrorMessage(error) } : { ok: true };
    } catch(error) {
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthActionResult> => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { ok: false, message: getAuthErrorMessage(error) };
      setIsRecoveringPassword(false);
      return { ok: true };
    } catch(error) {
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  const cancelPasswordRecovery = useCallback(async () => {
    setIsRecoveringPassword(false);
    await runBeforeSignOut();
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, []);

  const changeEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    try {
      const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: authRedirectUrl() });
      return error ? { ok: false, message: getAuthErrorMessage(error) } : { ok: true };
    } catch(error) {
      return { ok: false, message: getUnexpectedErrorMessage(error) };
    }
  }, []);

  const clearLinkNotice = useCallback(() => setLinkNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      retryInitialise,
      isRecoveringPassword,
      linkNotice,
      clearLinkNotice,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      requestPasswordReset,
      updatePassword,
      cancelPasswordRecovery,
      changeEmail,
    }),
    [state, retryInitialise, isRecoveringPassword, linkNotice, clearLinkNotice, signIn, signUp, signOut, deleteAccount, requestPasswordReset, updatePassword, cancelPasswordRecovery, changeEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** On web the tokens arrive in the page URL; remove them once read. */
function clearCallbackFromBrowserUrl() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  window.history.replaceState(window.history.state, '', window.location.pathname);
}
