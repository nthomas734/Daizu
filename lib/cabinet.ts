import type { BookDrink, ServiceMenu } from './menu';

type Choices = string[][];

// Bound memoization independently of catalog size. Clearing a cache can only
// repeat a calculation, never change which plan wins.
const CACHE_LIMIT = 8192;
const distinct = (names: string[]) => [...new Set(names)];
const covered = (options: string[], items: Set<string>) => options.some((n) => items.has(n));

export function cabinet(menu: ServiceMenu) {
  const drinks = menu.catalog ?? menu.recipes;
  const stock = menu.ingredients;
  const byName = new Map(stock.map((i) => [i.name, i]));
  const onHand = new Set(stock.filter((i) => i.on_hand).map((i) => i.name));
  const group = (n: string) => byName.get(n)?.group_name ?? 'Other';
  const batch = (n: string) => group(n) === 'Prep';
  const fresh = (n: string) => group(n) === 'Fresh';
  const purchase = (n: string) => !batch(n) && group(n) !== 'Essentials';
  const staple = (n: string) => ['Spirits', 'Liqueurs & bitters', 'Pantry'].includes(group(n));
  const parts = (n: string) => byName.get(n)?.parts ?? [];
  const noMilk = ['whole', 'oat'].every((n) => menu.milks.includes(n));
  const eligible = (d: BookDrink) =>
    !d.check_note && !(d.milk && noMilk) && d.ingredients.some((i) => !i.optional);

  function choices(d: BookDrink): Choices {
    return d.ingredients
      .filter((i) => !i.optional)
      .map((i) => (i.alternative ? [i.name, i.alternative.name] : [i.name]))
      .filter((options) => !covered(options, onHand));
  }
  const missing = (d: BookDrink) => distinct(choices(d).map((options) => options.join(' or ')));
  const ready = (d: BookDrink) => eligible(d) && !choices(d).length;
  const uses = (n: string) =>
    drinks.filter((d) =>
      d.ingredients.some(
        (i) =>
          i.name === n || i.alternative?.name === n || parts(i.name).some((options) => options.includes(n)),
      ),
    );

  // The finished batch is a separate stock switch. Its parts count for shopping
  // only while it's missing, even if some are also used directly in the drink.
  const pending = drinks
    .map((d) => {
      const direct = choices(d);
      const shopping: Choices = [];
      const afterPrep: Choices = [];
      for (const options of direct) {
        if (batch(options[0])) {
          for (const part of parts(options[0])) {
            if (covered(part, onHand)) continue;
            shopping.push(part);
            // A finished batch (or its substitute) also covers every part.
            afterPrep.push([...part, ...options]);
          }
        } else {
          shopping.push(options);
          afterPrep.push(options);
        }
      }
      return { d, direct, shopping, afterPrep };
    })
    .filter((entry) => entry.direct.length);
  const candidates = pending.filter(({ d }) => eligible(d));

  function rankings() {
    const rows = new Map<string, { n: string; uses: BookDrink[]; wins: BookDrink[] }>();
    for (const { d, direct, shopping } of pending) {
      const names = distinct([...direct.flat().filter(batch), ...shopping.flat()]);
      for (const n of names) {
        const row = rows.get(n) ?? { n, uses: [], wins: [] };
        row.uses.push(d);
        if (eligible(d) && direct.every((options) => options.includes(n))) row.wins.push(d);
        rows.set(n, row);
      }
    }
    return [...rows.values()].sort(
      (a, b) => b.uses.length - a.uses.length || b.wins.length - a.wins.length || a.n.localeCompare(b.n),
    );
  }

  function outcome(items: string[]) {
    const added = new Set(items);
    const newOnes: BookDrink[] = [];
    const prep: BookDrink[] = [];
    for (const { d, direct, afterPrep } of candidates) {
      if (direct.every((options) => covered(options, added))) newOnes.push(d);
      else if (afterPrep.every((options) => covered(options, added))) prep.push(d);
    }
    return { newOnes, prep };
  }

  function optimize(cap: 5 | 8, freshOnly: boolean) {
    const allowed = (n: string) => purchase(n) && (!freshOnly || fresh(n));
    const filter = (groups: Choices) => groups.map((options) => distinct(options.filter(allowed)));
    const feasible = (groups: Choices) => groups.every((options) => options.length);
    const recipes = candidates.map((c) => filter(c.shopping)).filter(feasible);
    const immediate = candidates.map((c) => filter(c.direct)).filter(feasible);
    const total = candidates.some((c) => c.direct.some((options) => batch(options[0])))
      ? candidates.map((c) => filter(c.afterPrep)).filter(feasible)
      : immediate;
    const best = plan(recipes, total, immediate, cap);
    return best.sort((a, b) => Number(fresh(b)) - Number(fresh(a)) || a.localeCompare(b));
  }

  return {
    drinks,
    stock,
    ready,
    missing,
    choices,
    rankings,
    optimize,
    outcome,
    purchase,
    staple,
    group,
    uses,
  };
}

// For each drink split one point equally among its still missing requirements.
// Credit every alternative its full share. The best k items can only overcount
// the drinks k purchases could add, so this bound never discards a better plan.
function limits(
  recipes: Choices[],
  items: Set<string>,
  slots: number,
  start: number,
  last: Map<string, number>,
) {
  if (!slots) return [recipes.filter((groups) => groups.every((options) => covered(options, items))).length];
  let unlocked = 0;
  const credits = new Map<string, number>();
  drinks: for (const groups of recipes) {
    const needs: Choices = [];
    for (const options of groups) {
      if (covered(options, items)) continue;
      if (!options.some((n) => (last.get(n) ?? -1) >= start)) continue drinks;
      needs.push(options);
    }
    if (!needs.length) {
      unlocked++;
      continue;
    }
    if (slots === 1) {
      for (const n of needs[0]) {
        if (needs.every((options) => options.includes(n))) credits.set(n, (credits.get(n) ?? 0) + 1);
      }
      continue;
    }
    if (needs.length > slots && new Set(needs.filter((options) => options.length === 1).flat()).size > slots)
      continue;
    for (const options of needs) {
      for (const n of options) credits.set(n, (credits.get(n) ?? 0) + 1 / needs.length);
    }
  }
  const sorted = [...credits.values()].sort((a, b) => b - a);
  const bounds = [unlocked];
  for (let k = 0; k < slots; k++) {
    unlocked += sorted[k] ?? 0;
    bounds.push(Math.min(recipes.length, Math.floor(unlocked + 1e-8)));
  }
  return bounds;
}

// Match the prototype's insertion order on ties. Plans using an earlier last
// recipe appeared first, then those with an earlier preceding recipe, etc.
// For the same recipe indices, traversal already follows the option order.
function earlier(path: number[], best: number[]) {
  for (let i = 1; i <= path.length && i <= best.length; i++) {
    const a = path[path.length - i],
      b = best[best.length - i];
    if (a !== b) return a < b;
  }
  return path.length < best.length;
}

// A purchase can affect a later decision if we can buy it again or if a
// later purchase could still help complete any drink using it. After that
// only its cost and the score already earned matter for comparing baskets.
function lastRelevant(recipes: Choices[], targets: Choices[]) {
  const last = new Map<string, number>();
  recipes.forEach((groups, i) => {
    for (const n of groups.flat()) last.set(n, i);
  });
  const relevant = new Map(last);
  for (const groups of targets) {
    const names = groups.flat();
    const until = names.reduce((i, n) => Math.max(i, last.get(n) ?? -1), -1);
    for (const n of names) relevant.set(n, Math.max(until, relevant.get(n) ?? -1));
  }
  return { last, relevant };
}

function plan(recipes: Choices[], total: Choices[], immediate: Choices[], cap: number) {
  let best: string[] = [];
  let bestPath: number[] = [];
  let bestScore = -Infinity;
  const path: number[] = [];
  const { last, relevant } = lastRelevant(recipes, [...total, ...immediate]);
  const seen = new Map<string, { score: number; path: number[] }>();
  const improves = (score: number) => score > bestScore || (score === bestScore && earlier(path, bestPath));

  // Only recurse when the basket grows, so depth is bounded by the item cap.
  function visit(items: Set<string>, start: number) {
    const slots = cap - items.size;
    const all = limits(total, items, slots, start, last);
    const now = total === immediate ? all : limits(immediate, items, slots, start, last);
    // k = 0 is the actual score. Higher k values bound larger baskets,
    // using the same weights for prep, immediate drinks and cost as the preview.
    const scores = all.map((count, k) => count * 1000 + now[k] * 20 - items.size - k);
    if (improves(scores[0])) {
      best = [...items].sort();
      bestPath = [...path];
      bestScore = scores[0];
    }
    const bound = Math.max(...scores.slice(1));
    for (let i = start; i < recipes.length; i++) {
      if (bound < bestScore || (bound === bestScore && i > (bestPath.at(-1) ?? -1))) break;
      const active = [...items].filter((n) => (relevant.get(n) ?? -1) >= i).sort();
      const key = JSON.stringify([i, slots, active]);
      const prior = seen.get(key);
      if (prior && (prior.score > scores[0] || (prior.score === scores[0] && !earlier(path, prior.path))))
        break;
      if (seen.size >= CACHE_LIMIT) seen.clear();
      seen.set(key, { score: scores[0], path: [...path] });
      path.push(i);
      // Earlier alternatives may have just won. Stop growing a basket once
      // no plan that large can still improve the score or the tie order.
      let extra = slots;
      function limit() {
        while (extra && !improves(scores[extra])) extra--;
        return items.size + extra;
      }
      for (const next of extend(items, recipes[i], limit)) visit(next, i + 1);
      path.pop();
    }
  }
  visit(new Set(), 0);
  return best;
}

// Walk alternatives in recipe order, merging duplicate partial baskets.
// Never materialize the Cartesian product, even for a long list of choices.
function* extend(items: Set<string>, groups: Choices, limit: () => number) {
  if (groups.every((options) => options.length === 1)) {
    const basket = new Set(items);
    for (const [name] of groups) basket.add(name);
    if (basket.size > items.size && basket.size <= limit()) yield basket;
    return;
  }
  const stack = [{ basket: items, index: 0 }];
  const seen = new Set<string>();
  while (stack.length) {
    const { basket, index } = stack.pop()!;
    const max = limit();
    if (max === items.size) return;
    if (basket.size > max) continue;
    const key = JSON.stringify([index, [...basket].sort()]);
    if (seen.has(key)) continue;
    if (seen.size >= CACHE_LIMIT) seen.clear();
    seen.add(key);
    if (index === groups.length) {
      if (basket.size > items.size) yield basket;
      continue;
    }
    const options = groups[index];
    // Every option already in the basket leads to the same next state.
    // Keep its first position so only branches buying an item can multiply.
    const held = options.findIndex((n) => basket.has(n));
    for (let j = options.length - 1; j >= 0; j--) {
      const n = options[j];
      if (j === held) stack.push({ basket, index: index + 1 });
      else if (basket.size < max && !basket.has(n))
        stack.push({ basket: new Set(basket).add(n), index: index + 1 });
    }
  }
}
