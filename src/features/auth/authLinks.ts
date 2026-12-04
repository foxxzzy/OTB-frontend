// Links in Supabase auth emails (password reset, email change, sign-up
// confirmation) open the app at a redirect URL we choose. Supabase appends
// a PKCE `code` or an error. This module builds those URLs and reads what comes back; the
// AuthProvider turns the result into a session.
//
// Every redirect URL must be allow-listed in the Supabase dashboard
// (Authentication → URL Configuration → Redirect URLs).

import * as Linking from 'expo-linking';

/** Where the password reset email sends the user. Also a route path (see linking.ts). */
export const RESET_PASSWORD_PATH = 'reset-password';

/** Absolute URL for this build: otb://…, exp://…/--/… in Expo Go, or the site origin on web. */
export function authRedirectUrl(path = ''): string {
  return Linking.createURL(path);
}

export type AuthCallback =
  | { kind: 'code'; code: string }
  | { kind: 'error'; message: string };

/** Reads a Supabase auth callback from a URL; null when the URL isn't one. */
export function parseAuthCallback(url: string, destinations = [authRedirectUrl(), authRedirectUrl(RESET_PASSWORD_PATH)]): AuthCallback | null {
  if (url.length > 16_384) return null;
  let parsed: URL;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.username || parsed.password || !destinations.some(destination => {
    try {
      const expected = new URL(destination);
      return parsed.protocol === expected.protocol && parsed.host === expected.host
        && parsed.pathname.replace(/\/$/, '') === expected.pathname.replace(/\/$/, '');
    } catch { return false; }
  })) return null;
  const params = new URLSearchParams(parsed.search);
  const fragment = new URLSearchParams(parsed.hash.slice(1));
  // Never adopt sessions supplied by a link. PKCE binds a code to this device's verifier.
  if (params.has('access_token') || params.has('refresh_token') || fragment.has('access_token') || fragment.has('refresh_token')) {
    return { kind: 'error', message: 'Please request a new email link and open it on the device where you requested it.' };
  }
  fragment.forEach((value, key) => { if (key.startsWith('error')) params.set(key, value); });

  const error = params.get('error_description') ?? params.get('error');
  if (error) return { kind: 'error', message: error.replace(/\+/g, ' ') };
  const code = params.get('code');
  if (code && params.getAll('code').length === 1 && code.length <= 2048) return { kind: 'code', code };
  return null;
}
