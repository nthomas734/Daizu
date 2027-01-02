import { createHmac } from 'node:crypto';
import type { ServiceMenu, BookDrink, Ingredient } from './menu';
import { supabaseAdmin } from './supabase';
import { whiskeyDrink, whiskeyOptions } from '@/components/board/ordering';
import { wineBoardLabel } from './wine';

// Use stable keys across pages. A truncated link set could otherwise hide
// a missing ingredient and put an incomplete recipe on the board.
export async function catalogRows(table: string, key: string, second?: string) {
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

// Only the opaque fingerprint goes to visitors. Rebuild each possible offer
// from the current server data when validating a previous choice.
function fingerprint(d: BookDrink) {
  const key = process.env.DAIZU_PASSWORD;
  if (!key) throw Error('Missing password');
  return createHmac('sha256', key)
    .update('daizu/order/v1/')
    .update(
      JSON.stringify([
        d.id,
        d.name,
        d.method,
        d.garnish,
        d.versionNote,
        d.ingredients.map((i) => [i.position, i.id, i.amount, i.detail, i.bottle]),
      ]),
    )
    .digest('base64url');
}

const regulars: Record<string, string[]> = {
  'OLD FASHIONED': ['Rye', 'Simple syrup', 'Angostura bitters', 'Orange bitters', 'Orange'],
  'GIN & TONIC': ['Gin', 'Tonic water', 'Lime'],
  DAIQUIRI: ['White rum', 'Lime', 'Demerara syrup'],
  'ESPRESSO TINI': ['Vodka', 'Espresso', 'Coffee liqueur', 'Simple syrup', 'Espresso beans'],
  'GOLD COAST': ['Rye', 'Honey syrup', 'Lemon', 'Hazy IPA'],
  'GARDEN MULE': [
    'Gin',
    'Raspberries',
    'Blackberries',
    'Strawberries',
    'Lime',
    'Hibiscus ginger beer',
    'Tonic water',
    'Mint',
  ],
  NEGRONI: ['Gin', 'Campari', 'Sweet vermouth', 'Orange'],
  'HOUSE HIGHBALL': ['Soda water'],
};
const pairings = [
  ['rye', 'Rye', 'Lemon'],
  ['gin', 'Gin', 'Lime'],
  ['vodka', 'Vodka', 'Lime'],
  ['rum', 'White rum', 'Lime'],
];
type Offered = { id: number; selection?: string };
export async function readService(guest = false, inventory = false): Promise<ServiceMenu> {
  return selectMenu(guest, inventory);
}
async function selectMenu(guest: boolean, inventory: boolean, order?: Offered): Promise<ServiceMenu> {
  const db = supabaseAdmin();
  const { data, error } = await db.from('daizu_service').select('*').single();
  if (error) throw error;
  const menu: ServiceMenu = {
    hosting: data.hosting,
    pours: [],
    recipes: [],
    ingredients: [],
    off: [],
    milks: [],
    specials: [],
  };
  if (guest && !menu.hosting) return menu;
  // Visitors only see the public menu copy, never the house measurements.
  if (data.house_cards) {
    const cards: NonNullable<ServiceMenu['houses']> = data.house_cards;
    menu.houses = guest ? Object.fromEntries(Object.entries(cards).map(([id,c]) => [
      id, {name:c.name, by:c.by, note:c.note, icon:c.icon, hint:c.hint, bourbonNote:c.bourbonNote}
    ])) : cards;
  }
  const [pours, off, stock, drinks, links] = await Promise.all([
    db.from('daizu_pours').select('*').order('id'),
    db.from('daizu_out_of_stock').select('category,item_id'),
    catalogRows('daizu_ingredients', 'name'),
    catalogRows('daizu_drinks', 'id'),
    catalogRows('daizu_drink_ingredients', 'drink_id', 'position'),
  ]);
  if (pours.error || off.error) throw pours.error || off.error;
  menu.pours = guest ? pours.data.filter((p) => p.qty > 0).map((p) => ({ ...p, qty: 1 })) : pours.data;
  for (const p of menu.pours) p.board_name = wineBoardLabel(p);
  const disabled = new Set<string>(off.data.filter((i) => i.category === 'drinks').map((i) => i.item_id));
  const on = new Set(stock.filter((s) => s.on_hand).map((s) => s.name));
  const whiskey = whiskeyOptions(stock);
  menu.whiskey = whiskey;
  menu.pairs = pairings.filter(([, a, b]) => on.has(a) && on.has(b)).map(([id]) => id);
  for (const [name, items] of Object.entries(regulars)) {
    const stocked = items.every(n => n === 'Rye' && whiskeyDrink(name) ? whiskey.length > 0 : on.has(n));
    if (!stocked || (name === 'HOUSE HIGHBALL' && !menu.pairs.length)) disabled.add(name);
  }
  menu.off = [...disabled];
  if (!guest) {
    menu.milks = off.data.filter((i) => i.category === 'milks').map((i) => i.item_id);
    menu.ingredients = stock;
    if (inventory) menu.catalog = [];
  }
  const index = new Map<number, Ingredient>(stock.map((i) => [i.id, i]));
  const ingredient = (id: number) => {
    const i = index.get(id);
    if (!i) throw Error('Incomplete stock');
    return i;
  };
  const away = new Map<string, string[]>();
  const featured: BookDrink[] = [];
  const byDrink = new Map<number, typeof links>();
  for (const line of links) {
    if (!byDrink.has(line.drink_id)) byDrink.set(line.drink_id, []);
    byDrink.get(line.drink_id)!.push(line);
  }
  for (const d of drinks) {
    if (guest && !d.featured) continue;
    const lines = (byDrink.get(d.id) || []).filter((x) => !x.omitted);
    const options = lines.map((x) =>
      (x.preferred_id
        ? [x.preferred_id]
        : [x.ingredient_id, x.alternative_id, x.other_id].filter(Boolean)
      ).map(ingredient),
    );
    const build = (chosen: Ingredient[], catalog = false): BookDrink => {
      let base = d.base;
      const ingredients = lines
        .map((x, pos) => {
          const i = chosen[pos],
            original = i.id === x.ingredient_id;
          if (i.id === x.alternative_id && x.alternative_base) base = x.alternative_base;
          const detail = original
            ? x.detail
            : i.id === x.match_id && x.detail
              ? i.name + ' (book · ' + x.detail + ')'
              : null;
          return {
            ...i,
            position: x.position,
            amount: x.amount,
            detail,
            optional: x.optional,
            spirit: x.spirit,
            alternative: catalog ? options[pos][1] : undefined,
            other: catalog ? options[pos][2] : undefined,
            pinned: catalog && x.preferred_id ? true : undefined,
          };
        })
        .filter((i) => catalog || i.on_hand);
      const item: BookDrink = {
        ...d,
        kind: 'recipe',
        base,
        ingredients,
        icon: d.order_card?.icon || d.illustration || d.glass,
        glassLabel: d.glass_label,
        versionNote: d.maker_note ?? undefined,
      };
      if (d.omit_leaf) {
        item.method = item.method.map((m) => m.replace(' Garnish with edible gold leaf.', ''));
        item.garnish = 'None';
        item.blurb = item.blurb.replace(', finished with gold leaf', '');
      }
      if (!catalog) item.selection = fingerprint(item);
      return item;
    };
    menu.catalog?.push(
      build(
        options.map((o) => o[0]),
        true,
      ),
    );
    const active = d.in_rotation !== false;
    if (
      (!active && !d.featured) ||
      d.check_note ||
      !lines.some((x) => !x.optional) ||
      (d.milk && ['whole', 'oat'].every((m) => menu.milks.includes(m)))
    )
      continue;
    const missing = options.filter((o, k) => !lines[k].optional && !o.some((i) => i.on_hand));
    if (missing.length) {
      if (active && !guest)
        for (const i of missing[0]) {
          if (missing.every((opts) => opts.some((x) => x.id === i.id)))
            away.set(i.name, [...(away.get(i.name) || []), d.name]);
        }
      continue;
    }
    let item = build(options.map((o) => o.find((i) => i.on_hand) || o[0]));
    if (order && order.id === d.id && item.selection !== order.selection) {
      if (!order.selection) continue;
      // An alternative remains valid if it was offered and is still in stock.
      // A stale signature never silently falls through to the new default.
      const available = options.map((o) => o.filter((i) => i.on_hand));
      const all = available.reduce<Ingredient[][]>(
        (paths, opts) => paths.flatMap((path) => opts.map((i) => [...path, i])),
        [[]],
      );
      const match = all.map((o) => build(o)).find((r) => r.selection === order.selection);
      if (!match) continue;
      item = match;
    }
    if (!guest && active) menu.recipes.push(item);
    if (d.featured) featured.push(item);
  }
  menu.specials = featured.sort((a, b) => a.featured! - b.featured!).slice(0, 2);
  if (guest && !order) {
    // Only explicitly published items. No stock, recipe lines, source, notes or tickets.
    menu.specials = menu.specials.map(
      ({ id, kind, name, board_name, glass, blurb, side, selection, icon }) =>
        ({
          id,
          kind,
          name,
          board_name,
          glass,
          blurb,
          side,
          selection,
          icon,
          ingredients: [],
          method: [],
          garnish: null,
          source_book: null,
          source_page: null,
          base: null,
          tastes: [],
          temp: null,
          milk: false,
          style: null,
          espresso: false,
        }) as BookDrink,
    );
  }
  if (!guest)
    menu.away = Array.from(away, ([name, drinks]) => ({ name, drinks }))
      .sort((a, b) => b.drinks.length - a.drinks.length)
      .slice(0, 6);
  return menu;
}
export async function resolveSpecial(
  body: {
    special?: { kind: string; id: number; selection?: string };
    milk?: string;
    temp?: string;
    category: string;
    drink: string;
  },
  guest = false,
) {
  const choice = body.special;
  if (!choice || !Number.isSafeInteger(choice.id)) return null;
  if (choice.kind === 'recipe' && typeof choice.selection !== 'string') return null;
  const menu = await selectMenu(guest, false, choice);
  const item =
    choice.kind === 'recipe'
      ? [...menu.recipes, ...(menu.specials || [])].find((d) => d.id === choice.id)
      : menu.pours.find((p) => p.id === choice.id && p.qty > 0);
  if (!item || choice.kind !== item.kind) return null;
  if (item.kind !== 'recipe') return body.category === 'bar' ? item : null;
  if (
    item.selection !== choice.selection ||
    item.side !== body.category ||
    (item.side === 'cafe' && item.temp !== 'both' && body.temp !== item.temp)
  )
    return null;
  if (item.milk && (!body.milk || !['whole', 'oat'].includes(body.milk) || menu.milks.includes(body.milk)))
    return null;
  // A ticket keeps the selected ingredients and drawing, never the entire order page.
  delete item.order_card;
  return item;
}
