import type { BookDrink, Ingredient, ServiceMenu } from './menu';
import type { Bottle } from './bottle-check';
import type { ShopLine } from './tonight-shop';
import { stockRule } from './stock-rules';

export type Stock = Bottle & { needs_check?: boolean };
export const available = (item: Stock) => item.on_hand && !item.needs_check;
export const states = [
  'Ready',
  'With a stand-in',
  'One prep away',
  'One ingredient away',
  'Missing ingredients',
] as const;
export const moods = ['Cozy', 'Bright', 'Bitter', 'Bubbly'] as const;
export type Mood = (typeof moods)[number];
type Line = BookDrink['ingredients'][number];
type Choice = {
  item: Stock;
  role: ReturnType<typeof stockRule>['role'];
  swap?: { for: string; note: string };
};
export type Plan = {
  drink: BookDrink;
  state: (typeof states)[number];
  ready: boolean;
  moods: Mood[];
  lines: (Choice & { line: Line })[];
  batches: Stock[];
  missing: Stock[];
  shopping: ShopLine[];
};
export type Person = 'Nathan' | 'Dez';
export type HistoryRow = { drink_id: number; person: Person; made_count: number; favourite: boolean };
export type Snapshot = {
  menu: Pick<ServiceMenu, 'ingredients' | 'catalog' | 'milks'>;
  history: HistoryRow[];
  dinner: string | null;
};
export function planName(p: Plan) {
  const { drink } = p;
  return / · (Book|Restaurant|Blended|Shaken)$/.test(drink.name)
    ? drink.name
    : drink.order_card?.name || drink.name;
}

const pantryAliases = new Map([
  ['lime juice', 'Lime'],
  ['lemon juice', 'Lemon'],
  ['mint leaves', 'Mint'],
  ['Meehan’s simple syrup', 'Simple syrup'],
  ['Meehan’s honey syrup', 'Honey syrup'],
  ['Meehan’s Demerara syrup', 'Demerara syrup'],
]);
function tags(drink: BookDrink, lines: Choice[]) {
  const moods: Mood[] = [];
  const has = (taste: string) => drink.tastes.includes(taste);
  if (has('sour') || has('tall')) moods.push('Bright');
  if (
    has('strong') ||
    has('rich') ||
    has('hot') ||
    (!has('tall') && ['whiskey', 'brandy'].includes(drink.base || ''))
  )
    moods.push('Cozy');
  if (has('bitter')) moods.push('Bitter');
  if (
    lines.some((x) =>
      /champagne|prosecco|sparkling|soda|tonic water|ginger (beer|ale)|lacroix|seltzer|\bipa\b|squirt/i.test(
        x.item.name,
      ),
    )
  )
    moods.push('Bubbly');
  return moods;
}
export function plansFor(menu: Snapshot['menu']): Plan[] {
  const stock = new Map<string, Stock>(menu.ingredients.map((i) => [i.name, i]));
  const named = (name?: string) => (name ? stock.get(name) : undefined);
  const current = (i: Ingredient): Stock => named(i.name) ?? i;
  function choose(drink: BookDrink, line: Line): Choice {
    const rule = stockRule(drink.entry ?? -1, line.position ?? -1, line.name);
    const { role } = rule;
    const exact = current(line);
    if (line.pinned || available(exact)) return { item: exact, role };
    const same = named(rule.equivalent) || named(pantryAliases.get(line.name));
    if (same && available(same)) return { item: same, role };
    for (const other of [line.alternative, line.other]) {
      if (other && available(current(other))) return { item: current(other), role };
    }
    const replacement = named(rule.standIn?.name);
    if (rule.standIn && replacement && available(replacement))
      return { item: replacement, role, swap: { for: same?.name || line.name, note: rule.standIn.note } };
    // Keep a known recipe for a missing batch even if the shorter class
    // name has no instructions. A bottle name alone never completes a batch.
    return { item: exact.parts?.length ? exact : (same ?? exact), role };
  }
  const plans: Plan[] = [];
  for (const drink of menu.catalog ?? []) {
    if (
      drink.side !== 'bar' ||
      drink.in_rotation === false ||
      drink.check_note ||
      drink.order_card?.batch ||
      (drink.milk && ['whole', 'oat'].every((m) => menu.milks.includes(m)))
    )
      continue;
    const lines = drink.ingredients
      .filter((i) => !i.optional)
      .map((line) => ({ line, ...choose(drink, line) }))
      .filter((x) => x.role !== 'garnish');
    if (!lines.length) continue;
    const batches = new Map<number, Stock>(),
      missing = new Map<number, Stock>();
    const shopping: ShopLine[] = [];
    const resolving = new Set<number>();
    function need(item: Stock, amount: string | null, detail?: string | null) {
      const have = available(item);
      if (!have && item.parts?.length && !resolving.has(item.id)) {
        if (batches.has(item.id)) return;
        resolving.add(item.id);
        for (const group of item.parts) {
          const choices = group
            .flatMap((name) => [named(name), named(pantryAliases.get(name))])
            .filter((s): s is Stock => !!s);
          const part = choices.find(available) ?? choices[0];
          if (part) need(part, null, `For ${item.name}`);
          else missing.set(item.id, item); // Unknown or broken prep link. Never infer ready.
        }
        resolving.delete(item.id);
        batches.set(item.id, item);
        return;
      }
      if (!have) missing.set(item.id, item);
      shopping.push({ id: item.id, name: item.name, group_name: item.group_name, have, amount, detail });
    }
    for (const { item, line } of lines) need(item, line.amount, line.detail);
    const state =
      missing.size === 1
        ? states[3]
        : missing.size > 1 || batches.size > 1
          ? states[4]
          : batches.size
            ? states[2]
            : lines.some((x) => x.swap)
              ? states[1]
              : states[0];
    plans.push({
      drink,
      lines,
      state,
      ready: !batches.size && !missing.size,
      moods: tags(drink, lines),
      shopping,
      batches: [...batches.values()],
      missing: [...missing.values()],
    });
  }
  return plans;
}

export function cabinetOrder(items: Stock[], plans: Plan[]) {
  const impact = new Map<number, number>();
  for (const plan of plans) {
    // Count only tonight's serves, including those this single check can unlock.
    if (!plan.ready && (plan.missing.length !== 1 || plan.batches.length)) continue;
    for (const id of new Set([...plan.lines.map((x) => x.item.id), ...plan.shopping.map((x) => x.id)])) {
      impact.set(id, (impact.get(id) ?? 0) + 1);
    }
  }
  return items
    .map((i) => ({ ...i, impact: impact.get(i.id) ?? 0 }))
    .sort(
      (a, b) =>
        Number(!!b.needs_check) - Number(!!a.needs_check) ||
        Number(b.on_hand) - Number(a.on_hand) ||
        (a.checked_at || '').localeCompare(b.checked_at || '') ||
        b.impact - a.impact ||
        a.name.localeCompare(b.name),
    );
}
export function method(drink: BookDrink) {
  const text = drink.method.join(' ');
  return /\bshake/i.test(text)
    ? 'Shaken'
    : /\bstir/i.test(text)
      ? 'Stirred'
      : /\bblend/i.test(text)
        ? 'Blended'
        : 'Built';
}
export function pick(plans: Plan[], mood: Mood, history: HistoryRow[]) {
  const favourite = (p: Plan) => history.some((h) => h.drink_id === p.drink.id && h.favourite);
  const rank = (p: Plan) =>
    Number(favourite(p)) * 10 +
    Number(p.lines.some((x) => x.item.level === 'low')) * 2 +
    Number(!p.lines.some((x) => x.swap));
  const choices = plans
    .filter((p) => p.moods.includes(mood))
    .sort((a, b) => rank(b) - rank(a) || a.drink.id - b.drink.id);
  return {
    ready: choices.filter((p) => p.ready).slice(0, 3),
    prep: choices.filter((p) => p.state === states[2]),
    shop: choices.filter((p) => p.state === states[3]),
  };
}
