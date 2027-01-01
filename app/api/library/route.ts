import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { catalogRows } from '@/lib/service-server';
import { wineBoardLabel } from '@/lib/wine';

export const dynamic = 'force-dynamic';
function reply(value: object, status = 200) {
  return NextResponse.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
type Stock = { name: string; group_name: string; dbId?: number; on_hand?: boolean; houseFormula?: boolean };
type Line = {
  item: string;
  alternative?: string;
  candidate?: string;
  position: number;
  equipment?: boolean;
  options?: string[];
};
type Recipe = { id: number; name: string; ingredients: Line[]; check_note?: string };
type Dataset = { stock: Stock[]; house: { name: string }[]; drinks: Recipe[]; mee: Recipe[] };
async function snapshot(list = false) {
  const db = supabaseAdmin();
  const [lib, stock, wines, off, shopping] = await Promise.all([
    db.from('daizu_library').select('settings,revision,catalog').single(),
    catalogRows('daizu_ingredients', 'name'),
    db.from('daizu_pours').select('*').eq('kind', 'wine').order('id'),
    db.from('daizu_out_of_stock').select('item_id').eq('category', 'drinks'),
    list ? db.rpc('daizu_cabinet', { ids: [] }) : null,
  ]);
  if (lib.error || wines.error || off.error || !lib.data) throw Error('Library unavailable');
  const data: Dataset = lib.data.catalog;
  const on = new Map(stock.map((s) => [s.name, s]));
  data.stock.forEach((row) => {
    const i = on.get(row.name);
    if (!i) throw Error('Missing stock');
    row.dbId = i.id;
    row.on_hand = i.on_hand;
  });
  const pours = wines.data.map((p) => ({ ...p, board_name: wineBoardLabel(p) }));
  const state = {
    ...lib.data.settings,
    stock: data.stock.filter((i) => i.on_hand).map((i) => i.name),
    wines: pours.flatMap((p, i) => (p.qty ? [i] : [])),
    disabled: data.house.flatMap((d, i) => (off.data.some((x) => x.item_id === d.name) ? [200 + i] : [])),
  };
  return {
    revision: lib.data.revision,
    data: { ...data, wines: pours },
    state,
    listed: shopping?.data?.listed ?? [],
    shoppingUnavailable: !!shopping?.error,
  };
}

export async function GET() {
  try {
    return reply(await snapshot(true));
  } catch {
    return reply({ error: 'Could not load the library.' }, 503);
  }
}
class InvalidChoice extends Error {}
function check(condition: unknown): asserts condition {
  if (!condition) throw new InvalidChoice();
}
function object(value: unknown): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value));
}
function bounded(x: unknown, length: number) {
  check(typeof x === 'string' && x.length <= length);
  return x;
}
function selection<T>(value: unknown, allowed: T[], cap = allowed.length) {
  check(
    Array.isArray(value) &&
      value.length <= cap &&
      new Set(value).size === value.length &&
      value.every((x) => allowed.includes(x)),
  );
  return value as T[];
}
function validate(s: unknown, prev: unknown, current: Awaited<ReturnType<typeof snapshot>>) {
  object(s);
  object(prev);
  const { data, state } = current;
  const recipes = [...data.drinks, ...data.mee],
    ids = recipes.map((d) => d.id);
  const stock = data.stock.map((i) => i.name),
    houses = data.house.map((_, i) => i + 200),
    wines = data.wines.map((_, i) => i);
  const aside = selection(s.aside, ids),
    keep = selection(
      s.keep,
      ids.filter((id) => !aside.includes(id)),
    );
  const night = selection(s.night, ids, 2),
    live = selection(s.live, night, 2);
  const owned = selection(s.stock, stock),
    on = new Set(owned);
  const serving = selection(s.wines, wines),
    disabled = selection(s.disabled, houses);
  const votes: Record<string, boolean> = {},
    scope: Record<string, number> = {},
    confirm: Record<string, boolean> = {};
  object(s.votes);
  object(s.scope);
  object(s.rule);
  object(s.versions);
  object(s.confirm);
  for (const [k, v] of Object.entries(s.votes)) {
    check(/^(?:[0-9]|10)$/.test(k) && v === true);
    votes[k] = true;
  }
  for (const [k, v] of Object.entries(s.scope)) {
    check(/^(0|[1-9]\d*)$/.test(k) && data.stock[+k] && [0, 1, 2].some((n) => n === v));
    scope[k] = Number(v);
  }
  const { single, batch, wait, reach } = s.rule;
  check(
    [1, 2, 3, 4, 5, 99].some((n) => n === single) &&
      [1, 2, 3, 4, 5, 99].some((n) => n === batch) &&
      typeof wait === 'boolean' &&
      typeof reach === 'boolean',
  );
  for (const [k, v] of Object.entries(s.confirm)) {
    const [id, p] = k.split('-').map(Number);
    check(k === id + '-' + p && typeof v === 'boolean' && recipes[id]?.ingredients[p]?.candidate);
    if (v) confirm[k] = true;
  }
  const versions: Record<number, { enabled: boolean; note: string; pick: string; omit: boolean }> = {};
  for (const [k, v] of Object.entries(s.versions)) {
    object(v);
    const d = recipes[+k];
    check(d && String(d.id) === k && typeof v.enabled === 'boolean');
    const alt = d.ingredients.find((x) => x.alternative),
      pick = bounded(v.pick ?? '', 180);
    check(!pick || (alt && [alt.item, alt.alternative].includes(pick)));
    check(!v.omit || d.ingredients.some((x) => x.item === 'Edible gold leaf'));
    versions[d.id] = { enabled: v.enabled, note: bounded(v.note ?? '', 400), pick, omit: v.omit === true };
  }
  // A sold-out special drops off both menus. Publishing a new one requires
  // its actual selected bottle and every finished batch to be on hand.
  if (JSON.stringify(live) !== JSON.stringify(state.live))
    for (const id of live) {
      if (state.live.includes(id)) continue;
      const d = recipes[id],
        mine = versions[id]?.enabled ? versions[id] : null;
      check(
        !d.check_note &&
          d.ingredients.every((i) => {
            if (i.equipment || (mine?.omit && i.item === 'Edible gold leaf')) return true;
            const options =
              confirm[id + '-' + i.position] && i.candidate
                ? [i.candidate]
                : mine?.pick && i.alternative
                  ? [mine.pick]
                  : (i.options ?? [i.item, i.alternative]);
            return options.some((n) => n && on.has(n));
          }),
      );
    }
  check(Array.isArray(s.drafts));
  const drafts = s.drafts.map((draft: unknown) => {
    object(draft);
    const name = bounded(draft.name, 100);
    check(name.trim());
    const kind = Number(draft.kind);
    check([1, 2, 3].includes(kind));
    const src = bounded(draft.src, 40);
    check(/^[a-zA-Z0-9_-]+$/.test(src));
    return { name, kind, src, ref: bounded(draft.ref ?? '', 500), text: bounded(draft.text ?? '', 50000) };
  });
  // Compare only the intended changes with real switches. Other phones may be
  // updating stock or receiving an order while this client has the page open.
  const delta = <T>(
    allowed: T[],
    previous: unknown,
    next: T[],
    actual: T[],
    key: (t: T) => string | number,
    number = false,
  ) => {
    const was = selection(previous, allowed);
    return allowed.flatMap((i) => {
      const now = next.includes(i);
      if (was.includes(i) === now || actual.includes(i) === now) return [];
      return [[key(i), number ? +now : now, number ? +!now : !now]];
    });
  };
  const changes = {
    stock: delta(stock, prev.stock, owned, state.stock, (n) => n),
    disabled: delta(houses, prev.disabled, disabled, state.disabled, (i) => data.house[i - 200].name),
    wines: delta(wines, prev.wines, serving, state.wines, (i) => data.wines[i].id, true),
  };
  return {
    prefs: {
      aside,
      keep,
      night,
      live,
      drafts,
      scope,
      versions,
      confirm,
      rule: { single, batch, wait, reach },
      votes,
    },
    changes,
  };
}

export async function POST(req: Request) {
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply({}, 415);
  const body = await req.json().catch(() => null);
  if (!Number.isSafeInteger(body?.revision)) return reply({}, 400);
  try {
    const current = await snapshot();
    if (current.revision !== body.revision) return reply({ error: 'Library changed.' }, 409);
    const input = validate(body.state, body.previous, current);
    const { data, error } = await supabaseAdmin().rpc('daizu_save_library', {
      expected: body.revision,
      ...input,
    });
    if (error || !Number.isSafeInteger(data))
      return reply({ error: 'Could not save library.' }, error?.code === 'P0001' ? 409 : 503);
    return reply({ revision: data });
  } catch (e) {
    return reply({ error: 'Could not save library.' }, e instanceof InvalidChoice ? 400 : 503);
  }
}
