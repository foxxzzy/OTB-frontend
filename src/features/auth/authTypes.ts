import type { Session, User } from '@supabase/supabase-js';
import type {AppError} from '@/lib/network/errors';

/**
 * Where the app is in the auth lifecycle. `initialising` lasts until the
 * persisted session (if any) has been restored from device storage.
 */
export type AuthState =
  | { status: 'initialising';error?:AppError }
  | { status: 'signedOut' }
  | { status: 'signedIn'; session: Session; user: User };

export interface EmailPasswordCredentials {
  email: string;
  password: string;
}

/** Outcome of an auth action; `message` is ready to show to the user. */
export type AuthActionResult = { ok: true } | { ok: false; message: string };

/**
 * Sign-up can succeed without a session when the Supabase project requires
 * email confirmation; the user must confirm before they are signed in.
 */
export type SignUpResult =
  | { ok: true; needsEmailConfirmation: boolean }
  | { ok: false; message: string };

/** A message about an auth email link the user just opened, shown once. */
export interface AuthLinkNotice {
  tone: 'info' | 'error';
  message: string;
}

export interface AuthContextValue {
  retryInitialise?:()=>Promise<void>;
  state: AuthState;
  /**
   * True after opening a password reset link: the user is signed in only to
   * choose a new password, and sees nothing else until they do (or cancel).
   */
  isRecoveringPassword: boolean;
  linkNotice: AuthLinkNotice | null;
  clearLinkNotice: () => void;
  signIn: (credentials: EmailPasswordCredentials) => Promise<AuthActionResult>;
  signUp: (credentials: EmailPasswordCredentials) => Promise<SignUpResult>;
  signOut: () => Promise<AuthActionResult>;
  /** Permanently deletes this account after server-side password verification. */
  deleteAccount: (password: string, confirmation: string) => Promise<AuthActionResult>;
  /** Emails a password reset link. Succeeds whether or not the address has an account. */
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  /** Sets a new password for the signed-in user and ends password recovery. */
  updatePassword: (password: string) => Promise<AuthActionResult>;
  /** Leaves password recovery without changing the password (signs out). */
  cancelPasswordRecovery: () => Promise<void>;
  /** Starts an email change; it takes effect once confirmed from the email link(s). */
  changeEmail: (email: string) => Promise<AuthActionResult>;
}
