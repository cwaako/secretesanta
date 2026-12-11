import { createClient } from '@supabase/supabase-js';

// Server-only client. The service role key must never reach the browser.
export function db() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase environment variables are missing');
  return createClient(url, key, { auth: { persistSession: false } });
}

export const keyOf = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

export function isAdmin(req) {
  const given = req.headers.get('x-admin-key');
  return Boolean(process.env.ADMIN_KEY) && given === process.env.ADMIN_KEY;
}

// The signed-in user behind a request, checked with Supabase. null if not signed in.
export async function userFrom(req) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  if (error || !data?.user?.email) return null;
  return data.user;
}

// Optional: ALLOWED_EMAIL_DOMAIN=yourcompany.com limits voting to that domain.
export function domainOk(email) {
  const d = String(process.env.ALLOWED_EMAIL_DOMAIN || '').trim().toLowerCase().replace(/^@/, '');
  if (!d) return true;
  return email.toLowerCase().endsWith(d.startsWith('.') ? d : '@' + d);
}
