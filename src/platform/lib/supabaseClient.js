import { createClient } from '@supabase/supabase-js';

/**
 * Reusable Supabase browser client (Phase 1 preparation).
 * Reads ONLY public/publishable Vite environment variables.
 * Never use or expose a service-role key in frontend code.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

const missingKeys = [];
if (!supabaseUrl) missingKeys.push('VITE_SUPABASE_URL');
if (!supabaseAnonKey) missingKeys.push('VITE_SUPABASE_ANON_KEY');

export const isSupabaseConfigured = missingKeys.length === 0;

const configurationMessage =
  `[communX] Missing Supabase environment variable(s): ${missingKeys.join(', ')}. ` +
  'Copy .env.example to .env.local and add your Supabase Project URL and anon/publishable key.';

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(configurationMessage);
}

/**
 * Nullable client instance so the frontend prototype keeps running cleanly
 * while .env.local is not yet configured.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Helper for Phase 2+ services that require an initialized Supabase client.
 * Fails loudly with a clear error when configuration is missing.
 */
export function getSupabaseClient() {
  if (!supabase) {
    throw new Error(configurationMessage);
  }
  return supabase;
}
