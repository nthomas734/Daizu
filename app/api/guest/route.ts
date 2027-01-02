import { NextRequest, NextResponse } from 'next/server';
import { acceptsWhiskey, whiskeyDrink, availablePairs, tonight, type OrderMenu } from '@/components/board/ordering';
import { readService, resolveSpecial } from '@/lib/service-server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendToRole } from '@/lib/push-server';
import { sendPushover } from '@/lib/pushover';
import { COCKTAILS, HIGHBALL_SPIRITS, STRENGTH_LEVELS } from '@/lib/menu';

// Keep the guest response small even if a service query starts returning
// household-only fields. The maker's saved snapshot never leaves with a receipt.
function guestMenu(menu: OrderMenu) {
  const open = menu.hosting;
  return {
    hosting: open,
    houses: open ? Object.fromEntries(COCKTAILS.flatMap(({name:key}) => {
      const card = menu.houses?.[key];
      if (!card || menu.off.includes(key)) return [];
      const {name, by, icon, note, hint, bourbonNote} = card;
      return [[key,{name,by,icon,note,hint,bourbonNote}]];
    })) : {},
    whiskey: open && COCKTAILS.some(d => whiskeyDrink(d.name) && !menu.off.includes(d.name))
      ? menu.whiskey?.map(({kind,label,name}) => ({kind,label,name})) : [],
    off: open ? COCKTAILS.filter((d) => menu.off.includes(d.name)).map((d) => d.name) : [],
    pairs: open ? availablePairs(menu, HIGHBALL_SPIRITS).map(({ id }) => id) : [],
    pours: open ? menu.pours.filter((p) => p.qty > 0).map(({ kind, id, name, board_name, note }) =>
      ({ kind, id, name, board_name, note, qty: 1 })) : [],
    specials: tonight(menu, true).map(({ id, kind, name, board_name, glass, blurb, side, icon, selection }) =>
      ({ id, kind, name, board_name, glass, blurb, side, icon, selection, ingredients: [] })),
    ingredients: [], recipes: [], milks: [],
  };
}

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
  if (!data) return absent;
  const kind = data.special?.kind;
  const special = kind === 'recipe' ? { kind, side: 'bar' }
    : kind === 'beer' || kind === 'wine' ? { kind } : null;
  return reply({ order: { ...data, special } });
}
export async function GET(req: NextRequest) {
  if (req.nextUrl.searchParams.has('id')) return ticket(req);
  try {
    const res = reply(guestMenu(await readService(true)));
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
  const pour = b.special && menu.pours.find((x) =>
    x.id === b.special.id && x.kind === b.special.kind && x.qty > 0);
  let recipe = null;
  if (b.special?.kind === 'recipe') {
    const offered = tonight(menu, true).find((d) => d.id === b.special.id);
    if (!offered || b.category !== 'bar' || offered.name !== b.drink ||
        typeof b.special.selection !== 'string' || !b.special.selection) return reply({}, 409);
    try {
      const resolveGuest: (body: typeof b, guest: boolean) => ReturnType<typeof resolveSpecial> = resolveSpecial;
      const item = await resolveGuest(b, true);
      if (!item || item.kind !== 'recipe' || item.side !== 'bar' || item.id !== offered.id) return reply({}, 409);
      recipe = item;
    } catch {
      return reply({}, 503);
    }
  }
  const cocktail = !b.special && COCKTAILS.find((x) => x.name === b.drink && !menu.off.includes(x.name));
  if (!recipe && !pour && !cocktail) return reply({}, 409);
  const quantity = pour ? 1 : b.quantity,
    strength = pour ? null : recipe ? 'standard' : b.strength;
  const highball = cocktail && cocktail.name === 'HOUSE HIGHBALL';
  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 4 ||
    (!pour && !STRENGTH_LEVELS.some((s) => s.id === strength)) ||
    (highball && !HIGHBALL_SPIRITS.some((s) => s.id === b.spirit))
  )
    return reply({}, 400);
  if (highball && !availablePairs(menu, HIGHBALL_SPIRITS).some((s) => s.id === b.spirit))
    return reply({}, 409);
  const whiskey = cocktail && whiskeyDrink(cocktail.name);
  if (whiskey && !acceptsWhiskey(menu, b.drink, b.spirit)) return reply({}, 409);
  const order = {
    customer,
    drink: recipe?.name ?? pour?.name ?? b.drink,
    notes: b.notes,
    quantity,
    strength,
    spirit: highball || whiskey ? b.spirit ?? null : null,
    special: recipe || pour || undefined,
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
