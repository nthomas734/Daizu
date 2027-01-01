import type { ServiceMenu, BookDrink, Ingredient } from './menu';
import { supabaseAdmin } from './supabase';
import { wineBoardLabel } from './wine';

// Use stable keys across pages. A truncated link set could otherwise hide
// a missing ingredient and put an incomplete recipe on the board.
async function catalogRows(table: string, key: string, second?: string) {
  const db = supabaseAdmin();
  const rows = [];
  const limit = 500;
  for (;;) {
    let query = db.from(table).select('*', { count: 'exact' }).order(key);
    if (second) query = query.order(second);
    const { data, error, count } = await query.range(rows.length, rows.length + limit - 1);
    if (error) throw error;
    rows.push(...data);
    if (count === null ? data.length < limit : rows.length >= count) return rows;
    if (!data.length) throw Error('Incomplete catalog');
  }
}

export async function readService(guest = false, inventory = false): Promise<ServiceMenu> {
  const db = supabaseAdmin();
  const { data, error } = await db.from('daizu_service').select('hosting').single();
  if (error) throw error;
  const menu: ServiceMenu = {
    hosting: data.hosting,
    pours: [],
    recipes: [],
    ingredients: [],
    off: [],
    milks: [],
  };
  if (guest && !menu.hosting) return menu;
  const [pours, off] = await Promise.all([
    db.from('daizu_pours').select('*').order('id'),
    db.from('daizu_out_of_stock').select('category,item_id'),
  ]);
  if (pours.error || off.error) throw pours.error || off.error;
  menu.pours = guest ? pours.data.filter((p) => p.qty > 0).map((p) => ({ ...p, qty: 1 })) : pours.data;
  for (const pour of menu.pours) pour.board_name = wineBoardLabel(pour);
  menu.off = off.data.filter((x) => x.category === 'drinks').map((x) => x.item_id);
  if (guest) return menu;
  menu.milks = off.data.filter((x) => x.category === 'milks').map((x) => x.item_id);
  const [stock, drinks, links] = await Promise.all([
    catalogRows('daizu_ingredients', 'name'),
    catalogRows('daizu_drinks', 'id'),
    catalogRows('daizu_drink_ingredients', 'drink_id', 'position'),
  ]);
  menu.ingredients = stock;
  if (inventory) menu.catalog = [];
  const index = new Map<number, Ingredient>(stock.map((i) => [i.id, i]));
  function ingredient(id: number) {
    const item = index.get(id);
    if (!item) throw Error('Missing stock record');
    return item;
  }
  const away = new Map<string, string[]>();
  for (const d of drinks) {
    let base = d.base;
    const originalLines: BookDrink['ingredients'] = links
      .filter((x) => x.drink_id === d.id)
      .sort((a, b) => a.position - b.position)
      .map((x) => {
        const original = ingredient(x.ingredient_id);
        const alternative = x.alternative_id ? ingredient(x.alternative_id) : undefined;
        return {
          ...original,
          alternative,
          position: x.position,
          amount: x.amount,
          optional: x.optional,
          spirit: x.spirit,
          detail: x.detail,
        };
      });
    // Keep the author's preferred pour and source details in the catalog.
    // Only resolve substitutions on the orderable menu and its ticket.
    const drink: BookDrink = { ...d, kind: 'recipe', ingredients: originalLines };
    menu.catalog?.push(drink);
    const ingredients = originalLines.map((i) => {
      if (i.on_hand || !i.alternative?.on_hand) return i;
      const chosen = links.find((x) => x.drink_id === d.id && x.position === i.position);
      if (chosen?.alternative_base) base = chosen.alternative_base;
      return { ...i, ...i.alternative, alternative: undefined, detail: null };
    });
    if (
      d.check_note ||
      !ingredients.some((x) => !x.optional) ||
      (d.milk && ['whole', 'oat'].every((x) => menu.milks.includes(x)))
    )
      continue;
    const missing = ingredients.filter((i) => !i.optional && !i.on_hand);
    const names = new Set(missing.flatMap((i) => (i.alternative ? [i.name, i.alternative.name] : [i.name])));
    for (const name of names) {
      if (missing.every((i) => i.name === name || i.alternative?.name === name))
        away.set(name, [...(away.get(name) || []), d.name]);
    }
    if (missing.length) continue;
    menu.recipes.push({
      ...drink,
      base,
      ingredients: ingredients.filter((i) => i.on_hand).map(({ alternative, ...i }) => i),
    });
  }
  menu.away = Array.from(away, ([name, drinks]) => ({ name, drinks }))
    .sort((a, b) => b.drinks.length - a.drinks.length)
    .slice(0, 6);
  return menu;
}

export async function resolveSpecial(body: {
  special?: { kind: string; id: number };
  milk?: string;
  temp?: string;
  category: string;
  drink: string;
}) {
  const menu = await readService();
  const choice = body.special;
  const item =
    choice?.kind === 'recipe'
      ? menu.recipes.find((d) => d.id === choice.id)
      : menu.pours.find((p) => p.id === choice?.id && p.qty > 0);
  if (!item || item.name !== body.drink || choice?.kind !== item.kind) return null;
  if (item.kind !== 'recipe') return body.category === 'bar' ? item : null;
  if (
    item.side !== body.category ||
    (item.side === 'cafe' && item.temp !== 'both' && body.temp !== item.temp)
  )
    return null;
  if (item.milk && (!body.milk || !['whole', 'oat'].includes(body.milk) || menu.milks.includes(body.milk)))
    return null;
  return item;
}
