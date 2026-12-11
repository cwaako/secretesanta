import { NextResponse } from 'next/server';
import { db, userFrom } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

// The signed-in person's own answer, so it shows on every device they use.
export async function GET(req) {
  const user = await userFrom(req);
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  const email = user.email.toLowerCase();
  const { data } = await db().from('responses').select('name, choice, wish').eq('email', email).maybeSingle();
  return NextResponse.json({ email, response: data || null });
}
