import { NextRequest, NextResponse } from 'next/server';
import { readService } from '@/lib/service-server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendToRole } from '@/lib/push-server';
import { sendPushover } from '@/lib/pushover';
import { COCKTAILS, HIGHBALL_SPIRITS, STRENGTH_LEVELS } from '@/lib/menu';

const cookie = 'daizu_guest';
function owner(req: NextRequest) {
  const value = req.cookies.get(cookie)?.value;
  return value && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value) ? value : null;
}
function reply(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
async function ticket(req: NextRequest, cancel = false) {
  const id = Number(req.nextUrl.searchParams.get('id'));
  const token = owner(req);
  const absent = reply({ error: 'not_found' }, 404);
  if (!token || !Number.isSafeInteger(id)) return absent;
  const db = supabaseAdmin();
  const access = await db
    .from('daizu_guest_tickets')
    .select('order_id')
    .eq('owner_id', token)
    .eq('order_id', id)
    .maybeSingle();
  if (access.error) return reply({}, 503);
  if (!access.data) return absent;
  const orders = db.from('daizu_orders');
  const fields =
    'id,category,drink,quantity,strength,spirit,status,ready_phrase_jp,ready_phrase_en,created_at,special';
  if (cancel) {
    const { data, error } = await orders
      .delete()
      .eq('id', id)
      .eq('guest', true)
      .eq('status', 'received')
      .gte('created_at', new Date(Date.now() - 5000).toISOString())
      .select('id,customer,drink')
      .maybeSingle();
    if (error || !data) return reply({}, 409);
    await sendToRole('barista', {
      title: 'Order cancelled',
      body: data.customer + ' cancelled ' + data.drink,
      url: '/barista',
      tag: 'daizu-order-' + id,
    });
    return reply({ ok: true });
  }
  const { data, error } = await orders.select(fields).eq('id', id).eq('guest', true).maybeSingle();
  if (error) return reply({}, 503);
  return data ? reply({ order: data }) : absent;
}
export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.has('id')) return ticket(req);
  try {
    const res = reply(await readService(true));
    if (!owner(req))
      res.cookies.set(cookie, crypto.randomUUID(), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/guest',
        maxAge: 86400,
      });
    return res;
  } catch {
    return reply({}, 503);
  }
}
export async function DELETE(req: NextRequest) {
  return ticket(req, true);
}
export async function POST(req: NextRequest) {
  const token = owner(req);
  if (!token || !req.headers.get('content-type')?.startsWith('application/json')) return reply({}, 403);
  const b = await req.json().catch(() => null);
  const customer = typeof b?.customer === 'string' ? b.customer.trim() : '';
  if (!customer || customer.length > 40 || typeof b.notes !== 'string' || b.notes.length > 300)
    return reply({}, 400);
  const menu = await readService(true).catch(() => null);
  if (!menu) return reply({}, 503);
  if (!menu.hosting) return reply({}, 403);
  const pour = b.special && menu.pours.find((x) => x.id === b.special.id && x.kind === b.special.kind);
  const cocktail = !b.special && COCKTAILS.find((x) => x.name === b.drink && !menu.off.includes(x.name));
  if (!pour && !cocktail) return reply({}, 409);
  const quantity = pour ? 1 : b.quantity,
    strength = pour ? null : b.strength;
  const highball = cocktail && cocktail.name === 'HOUSE HIGHBALL';
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 4 ||
    (!pour && !STRENGTH_LEVELS.some((s) => s.id === strength)) ||
    (highball && !HIGHBALL_SPIRITS.some((s) => s.id === b.spirit))
  )
    return reply({}, 400);
  const order = {
    customer,
    drink: pour ? pour.name : b.drink,
    notes: b.notes,
    quantity,
    strength,
    spirit: highball ? b.spirit : null,
    special: pour || undefined,
  };
  const { data: id, error } = await supabaseAdmin().rpc('daizu_guest_order', {
    ticket: order,
    owner_id: token,
  });
  if (error) return reply({}, error.code === 'P0001' ? 409 : 503);
  const title = '🍸 daizu — new guest order';
  const body = [
    customer + ' · ' + quantity + ' × ' + order.drink,
    order.spirit,
    strength !== 'standard' ? strength : null,
    order.notes,
  ]
    .filter(Boolean)
    .join('\n');
  try {
    const sent = await sendToRole('barista', {
      title,
      body,
      url: '/barista/order/' + id,
      tag: 'daizu-order-' + id,
    });
    if (!sent) await sendPushover('barista', body, { title });
  } catch {
    console.error('Guest order saved but alert failed');
  }
  return reply({ id });
}
