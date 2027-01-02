import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE, hasSession } from '@/lib/auth';
import { checkArguments } from '@/lib/bottle-check';
import { supabaseAdmin } from '@/lib/supabase';

function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(req: NextRequest) {
  try {
    if (!(await hasSession(req.cookies.get(AUTH_COOKIE)?.value))) return reply({}, 401);
    const origin = req.headers.get('origin');
    if (origin && (new URL(origin).host !== req.headers.get('host') || req.headers.get('sec-fetch-site') === 'cross-site')) return reply({}, 403);
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return reply({}, 415);
    const args = checkArguments(await req.json().catch(() => null));
    if (!args) return reply({ error: 'Check the bottle and opening choice.' }, 400);

    const { data, error } = await supabaseAdmin().rpc('daizu_check_bottle', args);
    if (error?.code === 'P0001') return reply({ error: 'Stock changed. Refresh the cabinet.' }, 409);
    if (error || data?.ingredient?.id !== args.p_id || !Number.isSafeInteger(data.revision)) throw Error();
    return reply(data, data.conflict ? 409 : 200);
  } catch {
    return reply({ error: 'Couldn’t save the check. Try again.' }, 503);
  }
}
