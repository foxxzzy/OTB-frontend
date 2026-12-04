// The one Supabase client for the whole app. Import `supabase` from here;
// never call `createClient` anywhere else.

// React Native's built-in URL ignores changes made through `url.searchParams`,
// which supabase-js uses to build query filters. The polyfill must load first.
import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { supabaseConfig } from './config';
import type { Database } from './database.types';
import { authStorage } from './authStorage';
import {supabaseFetch} from '@/lib/network/supabaseFetch';

export const supabase = createClient<Database>(supabaseConfig.url, supabaseConfig.publishableKey, {
  global:{fetch:supabaseFetch},
  db:{retry:false},
  auth: {
    flowType: 'pkce',
    // Persists the session on the device so it survives app restarts.
    storage: authStorage,
    persistSession: true,
    autoRefreshToken: true,
    // Auth email links (password reset, email change, sign-up confirmation)
    // are read explicitly on every platform by AuthProvider (authLinks.ts),
    // so supabase-js must not also consume them from the web URL.
    detectSessionInUrl: false,
  },
});

// On native, supabase-js cannot tell whether the app is in the foreground, so
// token refresh is tied to AppState (the pattern documented by supabase-js).
// Browsers handle this themselves via page visibility.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
