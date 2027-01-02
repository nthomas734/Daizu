import { NextRequest, NextResponse } from 'next/server';
import { flightCopy, sortFlight } from '@/components/board/flight-copy';
import { readService } from '@/lib/service-server';
import { supabaseAdmin } from '@/lib/supabase';
const fail = (status = 400) => NextResponse.json({ error: 'Could not update the menu.' }, { status });
export async function GET(req: NextRequest) {
  try {
    const menu=await readService(false, req.nextUrl.searchParams.has('inventory'));
    // Attach presentation copy only after stock and selection checks. Never
    // include the private catalog in the public guest endpoint or order data.
    for (const rows of [menu.recipes, menu.catalog]) {
      if (!rows) continue;
      sortFlight(rows.filter(d => d.side === 'bar')).forEach((drink, rank) => {
        drink.flight = { ...flightCopy(drink), rank };
      });
    }
    return NextResponse.json(req.nextUrl.searchParams.has('pairs')?{pairs:menu.pairs}:menu, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return fail(503);
  }
}
export async function POST(req: NextRequest) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return fail();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return fail();
  const { op, id, value, kind, qty } = body;
  const db = supabaseAdmin();
  if (op === 'add') {
    const name = String(body.name || '').trim(),
      note = String(body.note || '').trim();
    const board_name = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9 '&.-]/g, '')
      .trim();
    if (
      !['beer', 'wine'].includes(kind) ||
      !name ||
      name.length > 15 ||
      note.length > 70 ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 99 ||
      board_name.length > 15 ||
      !/[A-Z0-9]/.test(board_name)
    )
      return fail();
    const { error } = await db
      .from('daizu_pours')
      .insert({ kind, name, board_name, note, qty: kind === 'beer' ? qty : 1 });
    if (error) return fail(error.code === '23505' ? 409 : 500);
  } else if (op === 'hosting' && typeof value === 'boolean') {
    const { error } = await db.from('daizu_service').update({ hosting: value }).eq('id', true);
    if (error) return fail(500);
  } else if (!Number.isSafeInteger(id)) return fail();
  else if (op === 'stock' && typeof value === 'boolean') {
    let query = db.from('daizu_ingredients').update({ on_hand: value }).eq('id', id);
    if (typeof body.previous === 'boolean') query = query.eq('on_hand', body.previous);
    const { data, error } = await query.select('id');
    if (error || !data.length) return fail(409);
  } else if (op === 'out' && Number.isSafeInteger(body.ticket)) {
    const { error } = await db.rpc('daizu_mark_out', { ticket_id: body.ticket, ingredient: id });
    if (error) return fail(409);
  } else if (
    op === 'qty' &&
    Number.isInteger(value) &&
    value >= 0 &&
    Number.isInteger(qty) &&
    Math.abs(value - qty) === 1
  ) {
    const { error, data } = await db
      .from('daizu_pours')
      .update({ qty: value })
      .eq('id', id)
      .eq('qty', qty)
      .select('id');
    if (error || !data.length) return fail(409);
  } else return fail();
  return GET(req);
}
