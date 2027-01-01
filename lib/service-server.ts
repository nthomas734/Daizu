import type { ServiceMenu, BookDrink, Ingredient } from './menu';
import { supabaseAdmin } from './supabase';

export async function readService(guest = false): Promise<ServiceMenu> {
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
  menu.off = off.data.filter((x) => x.category === 'drinks').map((x) => x.item_id);
  if (guest) return menu;
  menu.milks = off.data.filter((x) => x.category === 'milks').map((x) => x.item_id);
  const [stock, drinks, links] = await Promise.all([
    db.from('daizu_ingredients').select('*').order('name'),
    db.from('daizu_drinks').select('*').order('id'),
    db.from('daizu_drink_ingredients').select('*').order('position'),
  ]);
  if (stock.error || drinks.error || links.error) throw stock.error || drinks.error || links.error;
  menu.ingredients = stock.data;
  const index = new Map<number, Ingredient>(stock.data.map((i) => [i.id, i]));
  const away = new Map<string, string[]>();
  for (const d of drinks.data) {
    const ingredients: BookDrink['ingredients'] = links.data
      .filter((x) => x.drink_id === d.id)
      .map((x) => ({
        ...index.get(x.ingredient_id)!,
        amount: x.amount,
        optional: x.optional,
        spirit: x.spirit,
      }));
    if (
      !ingredients.some((x) => !x.optional) ||
      (d.milk && ['whole', 'oat'].every((x) => menu.milks.includes(x)))
    )
      continue;
    const missing = [...new Set(ingredients.filter((i) => !i.optional && !i.on_hand).map((i) => i.name))];
    if (missing.length === 1) away.set(missing[0], [...(away.get(missing[0]) || []), d.name]);
    if (missing.length) continue;
    menu.recipes.push({ ...d, kind: 'recipe', ingredients: ingredients.filter((i) => i.on_hand) });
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
