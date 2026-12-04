// Reads the public Supabase settings for the app.
//
// Only the project URL and the *publishable* key belong in the app: both are
// shipped to every device and are safe to expose because row-level security
// decides what each signed-in user can reach. Service-role/secret keys bypass
// RLS and must only ever live in trusted backend services (Express BFF, Rust).
//
// Expo inlines `EXPO_PUBLIC_*` variables at build time, so each one must be
// read with a literal `process.env.NAME` expression (no destructuring).

interface SupabaseConfig {
  url: string;
  publishableKey: string;
}

function readSupabaseConfig(): SupabaseConfig {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const missing = [
    !url && 'EXPO_PUBLIC_SUPABASE_URL',
    !publishableKey && 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  ].filter(Boolean);

  if (!url || !publishableKey) {
    throw new Error(
      `Missing Supabase configuration: ${missing.join(', ')}. ` +
        'Copy .env.example to .env, fill in the values, then restart Expo with a cleared cache (npx expo start -c).',
    );
  }

  return { url, publishableKey };
}

export const supabaseConfig = readSupabaseConfig();
