import {AppError,normaliseError,ERROR_MESSAGES} from '@/lib/network/errors';
import {connectivity} from '@/lib/network/connectivity';
import { isAuthApiError, isAuthRetryableFetchError, isAuthWeakPasswordError, type AuthError } from '@supabase/supabase-js';

const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

// Keyed by Supabase Auth error codes (see `ErrorCode` in @supabase/auth-js).
const MESSAGES_BY_CODE: Record<string, string> = {
  invalid_credentials: 'That email and password don’t match an account.',
  email_exists: 'An account with this email already exists. Sign in instead.',
  user_already_exists: 'An account with this email already exists. Sign in instead.',
  email_address_invalid: 'Enter a valid email address.',
  validation_failed: 'Check your email address and password.',
  email_not_confirmed: 'Confirm your email address before signing in.',
  over_request_rate_limit: 'Too many attempts. Wait a moment and try again.',
  over_email_send_rate_limit: 'Too many attempts. Wait a moment and try again.',
  signup_disabled: 'New accounts can’t be created at the moment.',
  email_provider_disabled: 'Email sign-in isn’t available at the moment.',
  same_password: 'Choose a password that’s different from your current one.',
  email_address_not_authorized: 'Emails can’t be sent to that address.',
  otp_expired: 'That link has expired. Ask for a new one.',
  flow_state_expired: 'That link has expired. Ask for a new one.',
  flow_state_not_found: 'That link has already been used or has expired.',
  bad_code_verifier: 'Open the link on the device where you asked for it.',
  reauthentication_needed: 'For security, sign in again before changing this.',
};

/** Turns a Supabase auth error into a sentence we can show to the user. */
export function getAuthErrorMessage(error: AuthError): string {
  if(error instanceof AppError)return error.message;
  if (isAuthRetryableFetchError(error)) {
    if([ERROR_MESSAGES.timeout,ERROR_MESSAGES.offline,ERROR_MESSAGES.cancelled,'We couldn’t confirm whether this saved. Reload before trying again.'].includes(error.message))return error.message;
    // The SDK also uses this class for HTTP 5xx responses, not just failed fetches.
    if(error.status && error.status>=500)return 'The account service is having trouble. Please try again shortly.';
    return new AppError(connectivity()==='offline'?'offline':'connection').message;
  }
  // Supabase's weak-password message states the actual project rule
  // (e.g. minimum length), which is exactly what the user needs to see.
  if (isAuthWeakPasswordError(error)) return error.message;
  if (isAuthApiError(error) && error.code && MESSAGES_BY_CODE[error.code]) {
    return MESSAGES_BY_CODE[error.code];
  }
  return GENERIC_MESSAGE;
}

/** Metadata only: never log error bodies, credentials, session tokens or keys. */
export function reportSignUpFailure(error:unknown) {
  if(!__DEV__)return;
  const details=typeof error==='object' && error!==null?error:null;
  const message=details && 'message' in details && typeof details.message==='string'?details.message:'';
  // Classify recognised server failures without printing bodies that can contain personal data.
  const reason=/database error (saving|creating|querying)/i.test(message)?'database_signup'
    :/sending (confirmation|signup|sign.up) email/i.test(message)?'confirmation_email'
    :'unclassified';
  console.warn('Supabase signup failed',{
    name:details && 'name' in details && typeof details.name==='string'?details.name:'UnknownError',
    status:details && 'status' in details && typeof details.status==='number'?details.status:null,
    code:details && 'code' in details && typeof details.code==='string'?details.code:null,
    reason,
  });
}

/** For failures that are not Supabase auth errors (e.g. fetch threw). */
export function getUnexpectedErrorMessage(error?:unknown): string {
  return normaliseError(error).message;
}
