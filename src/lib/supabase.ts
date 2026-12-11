import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// These are injected at build time by Vite. The anon key is PUBLIC by design —
// data is protected by Row Level Security in the database, not by hiding the key.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True only when both env vars are present. The whole cloud layer is gated on this. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/** The client, or null when Supabase isn't configured (app runs localStorage-only). */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
