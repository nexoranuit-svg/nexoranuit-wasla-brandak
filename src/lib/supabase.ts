import { createClient } from '@supabase/supabase-js';

/**
 * Public project URL and publishable key: safe to ship to browsers.
 * Every table is protected by row-level security on the server.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://hqulaiwziwkoenghhumg.supabase.co';
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_nYvswZOqDlY_Wtlk36Wdkg_Mz_lkRx2';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'wasla.auth' },
});

/** Turns a Supabase / Postgres error into a stable code the UI can translate. */
export function errCode(e: unknown): string {
  const m = (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e)).toLowerCase();
  const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : '';
  if (m.includes('event_full')) return 'eventFull';
  if (m.includes('event_past')) return 'eventPast';
  if (m.includes('invalid login credentials')) return 'badLogin';
  if (m.includes('email not confirmed')) return 'notConfirmed';
  if (m.includes('already registered') || code === 'user_already_exists') return 'emailTaken';
  if (m.includes('password should be') || code === 'weak_password') return 'weakPassword';
  if (m.includes('rate limit') || code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') return 'rateLimit';
  if (m.includes('email address') && m.includes('invalid')) return 'badEmail';
  if (m.includes('failed to fetch') || m.includes('network')) return 'network';
  if (m.includes('ticket_invalid')) return 'ticketInvalid';
  if (code === '42501' || m.includes('row-level security') || m.includes('forbidden')) return 'forbidden';
  return 'generic';
}
