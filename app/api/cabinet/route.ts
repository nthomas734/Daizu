import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function names(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((name) => typeof name === 'string' && name.trim());
}

async function cabinet(ids: number[]) {
  try {
    const { data, error } = await supabaseAdmin().rpc('daizu_cabinet', { ids });
    if (error?.code === 'P0001') return reply({ error: 'Stock changed. Refresh the plan.' }, 409);
    if (error || !names(data?.listed) || !names(data?.added)) throw new Error();
    return reply(ids.length ? { listed: data.listed, added: data.added } : { listed: data.listed });
  } catch {
    return reply({ error: 'Could not reach the shopping list.' }, 503);
  }
}

export async function GET() {
  return cabinet([]);
}

export async function POST(req: Request) {
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply({ error: 'Expected JSON.' }, 415);
  }
  const body = await req.json().catch(() => null);
  const ids = body?.ids;
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 8 ||
    !ids.every((id) => Number.isSafeInteger(id) && id > 0)
  ) {
    return reply({ error: 'Choose one to eight stock items.' }, 400);
  }
  return cabinet([...new Set<number>(ids)]);
}
