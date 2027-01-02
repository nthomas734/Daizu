import type { BookDrink, ServiceMenu } from '@/lib/menu';

// Also accept menus and saved tickets from before the archive was added.
export type OrderRecipe = BookDrink & {
  selection?: string;
  glassLabel?: string | null;
  icon?: string;
  versionNote?: string;
  equipment?: (string | { amount?: string; item: string })[];
};
export type OrderMenu = ServiceMenu & { specials?: OrderRecipe[]; pairs?: string[] };

export function whiskeyDrink(name: string) {
  return name === 'OLD FASHIONED' || name === 'GOLD COAST';
}

export function whiskeyOptions(stock: ServiceMenu['ingredients']) {
  return (['rye', 'bourbon'] as const).flatMap(kind => {
    const row = stock.find(s => s.name.toLowerCase() === kind && s.on_hand);
    if (!row) return [];
    const bottle = row.bottle?.trim();
    const label = bottle?.replace(/ Bottled-in-Bond$/i, '') || row.name;
    const name = !bottle || bottle.toLowerCase().endsWith(kind) ? bottle || row.name : bottle + ' ' + kind;
    return [{kind, label, name}];
  });
}

export function acceptsWhiskey(menu: ServiceMenu, drink: string, spirit: unknown) {
  if (!whiskeyDrink(drink)) return true;
  // Old clients omit the bottle. Their original order is always rye.
  return menu.whiskey?.some(w => spirit == null ? w.kind === 'rye' : w.name === spirit) ?? spirit == null;
}

export function tonight(menu: OrderMenu, guest: boolean) {
  if (guest && !menu.hosting) return [];
  return (menu.specials ?? []).slice(0, 2).filter((d) => d.kind === 'recipe' && d.side === 'bar');
}

export function availablePairs<T extends { id: string }>(menu: OrderMenu, spirits: readonly T[]) {
  return spirits.filter(({ id }) => !menu.pairs || menu.pairs.includes(id));
}

// A new default does not revoke a previously offered pour. Only the server
// can validate the opaque token for guests, who never receive stock or lines.
export function reviewPour(
  chosen: OrderRecipe,
  current: OrderRecipe | undefined,
  stock: ServiceMenu['ingredients'],
  rejected: boolean,
  guest: boolean,
) {
  if (!current) return { message: 'That drink is unavailable. No available alternative.' };
  const changed = current.selection !== chosen.selection;
  const lines = guest ? [] : chosen.ingredients.flatMap((line, index) => {
    const next = current.ingredients.find((x, i) => (x.position ?? i) === (line.position ?? index));
    if (next?.id === line.id) return [];
    const previous = stock.find((x) => x.id === line.id);
    return [{ line, next, lost: previous ? !previous.on_hand : !chosen.selection }];
  });
  if (!rejected && !lines.some((x) => x.lost)) return null;
  if ((!changed && chosen.selection) || (!changed && !lines.length) ||
      lines.some(({ next }) => !next || next.on_hand === false)) {
    return { message: 'That pour is unavailable. No available alternative.' };
  }
  const before = lines.map(({ line }) => line.name).join(' + ');
  const after = lines.map(({ next }) => next?.name).join(' + ');
  return {
    message: before ? before + ' unavailable.' : 'The pour for this drink has changed.',
    action: after ? 'Switch to ' + after : 'Accept the new pour',
    replacement: current,
  };
}
