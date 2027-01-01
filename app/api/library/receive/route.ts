import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE, hasSession } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function validName(name: unknown): name is string {
  return typeof name === 'string' && !!name.trim() && name.length <= 120 && !/[\x00-\x1f\x7f]/.test(name);
}

function sign(value: string) {
  return createHmac('sha256', process.env.DAIZU_PASSWORD!).update('daizu/receipt/v1/').update(value).digest();
}
export async function POST(req: NextRequest) {
  try {
    if (!(await hasSession(req.cookies.get(AUTH_COOKIE)?.value))) {
      return reply({ error: 'Household sign-in required.' }, 401);
    }
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply({ error: 'Expected JSON.' }, 415);
    }
    const { action, names, undo } = (await req.json().catch(() => null)) ?? {};
    if (action === 'restore') {
      if (typeof undo?.payload !== 'string' || typeof undo.signature !== 'string') return reply({}, 400);
      const signature = Buffer.from(undo.signature, 'base64url');
      if (signature.length !== 32 || !timingSafeEqual(sign(undo.payload), signature)) return reply({}, 403);
      const { receipt, expires } = JSON.parse(undo.payload);
      if (expires < Date.now()) return reply({}, 409);
      const { data, error } = await supabaseAdmin().rpc('daizu_restore_receipt', { receipt });
      if (error || !Array.isArray(data?.listed)) throw Error();
      return reply({ listed: data.listed });
    }
    // The eight-item cap is for sends. Select all can receive several sends together.
    if (
      (action !== 'receive' && action !== 'unlist') ||
      !Array.isArray(names) ||
      !names.length ||
      !names.every(validName)
    ) {
      return reply({ error: 'Choose items on the shopping list.' }, 400);
    }

    const { data, error } = await supabaseAdmin().rpc('daizu_receive', {
      action,
      names: [...new Set<string>(names.map((name: string) => name.trim()))],
    });
    if (error?.code === 'P0001') return reply({ error: 'Shopping list changed. Refresh the list.' }, 409);
    if (error || !Array.isArray(data?.listed) || !data.listed.every(validName)) throw new Error();
    const payload = JSON.stringify({ receipt: data.receipt, expires: Date.now() + 120000 });
    return reply({ listed: data.listed, undo: { payload, signature: sign(payload).toString('base64url') } });
  } catch {
    return reply({ error: 'Could not update the shopping list.' }, 503);
  }
}
