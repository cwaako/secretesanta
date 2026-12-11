import { NextResponse } from 'next/server';
import { db, keyOf, userFrom, domainOk } from '../../../lib/supabase';

export async function POST(req) {
  const user = await userFrom(req);
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  const email = user.email.toLowerCase();
  if (!domainOk(email)) return NextResponse.json({ error: 'Please sign in with your work email.' }, { status: 403 });

  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  const choice = body.choice === 'in' ? 'in' : body.choice === 'out' ? 'out' : null;
  const wish = choice === 'in' ? String(body.wish || '').trim().slice(0, 200) : '';
  if (!name || !choice) return NextResponse.json({ error: 'Name and answer are required.' }, { status: 400 });

  // One row per email: answering again from any device replaces the earlier answer.
  const { error } = await db().from('responses').upsert(
    { email, name, name_key: keyOf(name), choice, wish, updated_at: new Date().toISOString() },
    { onConflict: 'email' }
  );
  if (error) return NextResponse.json({ error: 'Could not save. Please try again.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
