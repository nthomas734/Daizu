import { createHash } from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase';
import { compareShop, shopNeeds, type Selection, type ShopLine } from '@/lib/tonight-shop';

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function valid(row: Selection) {
  return (
    row &&
    Number.isSafeInteger(row.id) &&
    row.id > 0 &&
    typeof row.have === 'boolean' &&
    Number.isInteger(row.count) &&
    row.count >= 1 &&
    row.count <= 99 &&
    (row.amount === null || (typeof row.amount === 'string' && row.amount.length <= 96))
  );
}

export async function POST(req: Request) {
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return reply({ error: 'Expected JSON.' }, 415);
  const body = await req.json().catch(() => null);
  const lines: Selection[] = body?.lines;
  const send = body?.action === 'send';
  if (
    (!send && body?.action !== 'preview') ||
    !Array.isArray(lines) ||
    !lines.length ||
    lines.length > 4096 ||
    !lines.every(valid) ||
    (send && (typeof body.version !== 'string' || !/^[a-f0-9]{64}$/.test(body.version)))
  )
    return reply({ error: 'Invalid shopping selection.' }, 400);

  const stock_ids = [...new Set(lines.map((l) => l.id))].sort((a, b) => a - b);
  if (stock_ids.length > 512) return reply({ error: 'Too many items.' }, 400);
  const stale = () => reply({ error: 'Stock or list changed.' }, 409);
  try {
    const db = supabaseAdmin();
    const { data, error } = await db.rpc('daizu_tonight_shop', { stock_ids });
    if (error?.code === 'P0001') return stale();
    if (error || !Array.isArray(data?.stock) || !Array.isArray(data.pending)) throw new Error();
    const stock = new Map<number, ShopLine>(data.stock.map((i: ShopLine) => [i.id, i]));
    if (lines.some((l) => stock.get(l.id)?.have !== l.have))
      return reply({ error: 'Stock changed.', stock: true }, 409);

    // Only trusted inventory supplies names and groups. Never accept a client
    // list of additions, pending counts, grocery names or freeform notes.
    const { needs } = shopNeeds(lines.map(({ id, count, amount }) => ({ ...stock.get(id)!, amount, count })));
    const differences = compareShop(needs, data.pending);
    const version = createHash('sha256')
      .update(JSON.stringify([lines, data, differences]))
      .digest('hex');
    if (!send) return reply({ version, differences });
    if (version !== body.version) return stale();

    const additions = differences.flatMap(({ id, add }) => {
      if (!add) return [];
      const need = needs.find((n) => n.id === id)!;
      // A stock label may say "lime juice". Write the fruit unit explicitly.
      const fruit = need.juice > 0 && /^\d+$/.test(add);
      return [{ id, qty: fruit ? add + ' ' + need.key + (add === '1' ? '' : 's') : add }];
    });
    if (!additions.length) return reply({ added: 0 });
    const result = await db.rpc('daizu_tonight_shop', { stock_ids, expected: data, additions });
    if (result.error?.code === 'P0001') return stale();
    if (result.error || result.data?.added !== additions.length) throw new Error();
    return reply({ added: result.data.added });
  } catch {
    return reply({ error: 'Could not verify the Dashi list.' }, 503);
  }
}
