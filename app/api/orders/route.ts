import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { availablePairs, acceptsWhiskey, whiskeyDrink } from '@/components/board/ordering';
import {DRINKS, COCKTAILS, HIGHBALL_SPIRITS} from '@/lib/menu';
import {readService, resolveSpecial} from '@/lib/service-server';
import { sendPushover } from '@/lib/pushover';
import { sendToRole } from '@/lib/push-server';
import { askPush, readMornings } from '@/lib/ahead-server';
import { devData, devOrders } from '@/dev/fixtures';

export const runtime = 'nodejs';

// GET — fetch recent orders (last 24h). The barista hub filters this for
// the queue view; the customer's confirm screen pulls a single order by id.
export async function GET(req: NextRequest) {
  // DEV ONLY: ?data=worst etc. (dev/fixtures.ts); null in production
  const dev = devData(req);
  if (dev) return NextResponse.json({ orders: devOrders(dev) });
  const sb = supabaseAdmin();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await sb
    .from('daizu_orders')
    .select('*')
    // An order waiting for the morning shows however long ago it was placed
    .or(`created_at.gte.${dayAgo},status.eq.scheduled,queued_at.gte.${dayAgo}`)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('orders GET failed:', error);
    return NextResponse.json({ error: 'database_error' }, { status: 500 });
  }
  return NextResponse.json({ orders: data });
}

// POST — create a new order, then push it to the bartender's phone(s).
export async function POST(req: NextRequest) {
  const body = await req.json();
  const sb = supabaseAdmin();
  const isCocktail = body.category === 'bar';
  if (!body.special && !(isCocktail ? COCKTAILS : DRINKS).some(item => item.name === body.drink))
    return NextResponse.json({ error: 'sold_out' }, { status: 409 });
  const special=body.special?await resolveSpecial(body):null;
  if(body.special&&!special)return NextResponse.json({error:'sold_out'},{status:409});
  if (special) {
    body.drink = special.name;
    body.strength = 'standard';
    body.spirit = null;
    if (special.kind !== 'recipe') body.quantity = 1;
  } else if (isCocktail) {
    const menu = await readService().catch(() => null);
    if (!menu) return NextResponse.json({ error: 'service_unavailable' }, { status: 503 });
    if (!acceptsWhiskey(menu, body.drink, body.spirit) || menu.off.includes(body.drink) || (body.drink === 'HOUSE HIGHBALL' &&
        !availablePairs(menu, HIGHBALL_SPIRITS).some((s) => s.id === body.spirit)))
      return NextResponse.json({ error: 'sold_out' }, { status: 409 });
    if (!whiskeyDrink(body.drink) && body.drink !== 'HOUSE HIGHBALL') body.spirit = null;
  }
  if(body.drink==='DRIP COFFEE'&&!isCocktail){
    body.temp='hot';body.milk=null;
    body.extras=(body.extras||[]).filter((x:string)=>x!=='extra_shot')
  }

  // Order ahead: a cafe drink for the morning waits as 'scheduled' until
  // it's time to make it (lib/ahead.ts). Only a time still to come counts.
  const wantMs = !isCocktail && typeof body.wantAt === 'string' ? Date.parse(body.wantAt) : NaN;
  const ahead = Number.isFinite(wantMs) && wantMs > Date.now() + 10 * 60_000 && wantMs < Date.now() + 36 * 3_600_000;

  // Build a clean insert payload — only fields the schema knows about.
  // Coffee fields are NULL/empty for bar orders, and vice versa.
  const payload = {
    customer:  body.customer || body.name || 'Dez',
    category:  body.category || 'cafe',
    drink:     body.drink,
    ...(special?{special}:{}),
    temp:      isCocktail ? null : body.temp,
    milk:      isCocktail ? null : (body.milk ?? null),
    syrups:    isCocktail ? [] : (body.syrups || []),
    sweetness: isCocktail ? null : (body.sweetness || 'normal'),
    extras:    isCocktail ? [] : (body.extras || []),
    strength:  isCocktail ? (body.strength || 'standard') : null,
    quantity:  isCocktail ? (body.quantity || 1) : 1,
    spirit:    isCocktail ? (body.spirit ?? null) : null,
    notes:     body.notes || '',
    status:    ahead ? 'scheduled' : 'received',
    want_at:   ahead ? new Date(wantMs).toISOString() : null,
    // The ordering device, if it's opted in to push — gets the "ready" ping
    push_endpoint: body.pushEndpoint || null,
  };

  const { data, error } = await sb
    .from('daizu_orders')
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    if(error?.code==='P0001')return NextResponse.json({error:'sold_out'},{status:409});
    console.error('orders POST failed:', error);
    return NextResponse.json({ error: 'create_failed' }, { status: 500 });
  }

  // Optionally save as a favorite
  const cocktail = isCocktail && (!special || special.kind === 'recipe');
  if (body.saveAsFav && (!cocktail || (typeof body.customer === 'string' && body.customer.trim().toLowerCase() === 'dez'))) {
    const favLabel = isCocktail
      ? `${body.drink.toLowerCase()}${body.strength && body.strength !== 'standard' ? ` (${body.strength})` : ''}`
      : `${body.drink.toLowerCase()} (${body.temp})`;
    await sb.from('daizu_favorites').insert({
      label: favLabel,
      ...(cocktail && special ? { subcategory: 'recipe:' + special.id } : {}),
      category: body.category || 'cafe',
      drink: body.drink,
      temp: body.temp ?? null,
      milk: body.milk ?? null,
      syrups: body.syrups || [],
      sweetness: body.sweetness || 'normal',
      extras: body.extras || [],
      strength: isCocktail ? (body.strength || 'standard') : null,
      quantity: isCocktail ? (body.quantity || 1) : 1,
      spirit: isCocktail ? (body.spirit ?? null) : null,
      notes: body.notes || '',
      customer: payload.customer,
    });
  }

  // For the morning: one ping saying when, and what it asks of him
  if (ahead) {
    const ask = askPush(data, await readMornings());
    const reached = await sendToRole('barista', ask, payload.push_endpoint);
    if (reached === 0) await sendPushover('barista', `${ask.title}\n${ask.body}`, { title: ask.title });
    return NextResponse.json({ order: data });
  }

  // Build the notification body. Different shape per category.
  const description = isCocktail
    ? [
        body.quantity && body.quantity > 1 ? `× ${body.quantity}` : null,
        body.strength && body.strength !== 'standard' ? body.strength : null,
        body.spirit ? `with ${body.spirit}` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : [
        body.temp,
        body.milk ? `${body.milk} milk` : null,
        body.syrups?.length ? body.syrups.join(', ') : null,
        body.extras?.length ? body.extras.join(', ') : null,
      ]
        .filter(Boolean)
        .join(' · ');

  const title = isCocktail ? '🍸 daizu — new order' : '☕ daizu — new order';
  const msgBody = `New order from ${payload.customer}: ${body.drink.toLowerCase()}${
    description ? `\n${description}` : ''
  }${body.notes ? `\nNote: ${body.notes}` : ''}`;

  // Web push to every bartender device except the one that placed the
  // order. Pushover only as a fallback until a bartender phone opts in.
  const pushed = await sendToRole(
    'barista',
    { title, body: msgBody, url: `/barista/order/${data.id}`, tag: `daizu-order-${data.id}` },
    payload.push_endpoint
  );
  if (pushed === 0) await sendPushover('barista', msgBody, { title });

  return NextResponse.json({ order: data });
}

// DELETE — clear all non-ready orders. (Called by "clear all" in barista hub.)
export async function DELETE() {
  const sb = supabaseAdmin();
  const { error } = await sb
    .from('daizu_orders')
    .delete()
    .in('status', ['received', 'brewing', 'cancelled']);
  if (error) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
