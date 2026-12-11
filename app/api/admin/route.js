import { NextResponse } from 'next/server';
import { db, isAdmin } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Wrong organiser key.' }, { status: 401 });
  const client = db();
  const [r, s] = await Promise.all([
    client.from('responses').select('email, name, choice, wish, updated_at').order('name'),
    client.from('roster').select('names').eq('id', 1).maybeSingle(),
  ]);
  if (r.error) return NextResponse.json({ error: 'Could not load.' }, { status: 500 });
  return NextResponse.json({ responses: r.data, roster: s.data?.names || '' });
}

export async function POST(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Wrong organiser key.' }, { status: 401 });
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request.' }, { status: 400 }); }
  const names = String(body.roster || '').slice(0, 20000);
  const { error } = await db().from('roster').upsert({ id: 1, names });
  if (error) return NextResponse.json({ error: 'Could not save the list.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
