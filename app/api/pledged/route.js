import { NextResponse } from 'next/server';
import { db } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

// Public: only people who opted in. Opt-outs are never sent to the browser.
export async function GET() {
  const { data, error } = await db().from('responses').select('name, wish').eq('choice', 'in').order('name');
  if (error) return NextResponse.json({ error: 'Could not load.' }, { status: 500 });
  return NextResponse.json({ people: data });
}
