import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendToRole } from '@/lib/push-server';
import { devData, devOrders } from '@/dev/fixtures';

export const runtime = 'nodejs';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // DEV ONLY: ?data=worst etc. (dev/fixtures.ts); null in production
  const dev = devData(req);
  if (dev) {
    const o = devOrders(dev).find((x) => String(x.id) === id);
    return o ? NextResponse.json({ order: o }) : NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from('daizu_orders')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  return NextResponse.json({ order: data });
}

// ?by=customer — the customer cancelled inside the 5 seconds. Tell the
// bartender, with the order's own tag so it replaces the "new order"
// notification. A bartender's swipe-delete sends no push.
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const byCustomer = req.nextUrl.searchParams.get('by') === 'customer';
  const sb = supabaseAdmin();
  const query=sb.from('daizu_orders').delete().eq('id',id);
  if (byCustomer) query.in('status', ['received', 'scheduled']);
  const {data:gone,error}=await query.select().maybeSingle()
  if (error) {
    return NextResponse.json({ error: 'delete_failed' }, { status: 500 });
  }
  if (byCustomer && !gone) return NextResponse.json({error:'already_started'},{status:409});
  if (byCustomer && gone) {
    const emoji = gone.category === 'bar' ? '🍸' : '☕';
    await sendToRole(
      'barista',
      {
        title: `${emoji} order cancelled`,
        body: `${gone.customer} cancelled the ${gone.drink.toLowerCase()}`,
        url: '/barista',
        tag: `daizu-order-${gone.id}`,
      },
      gone.push_endpoint
    );
  }
  return NextResponse.json({ ok: true });
}
