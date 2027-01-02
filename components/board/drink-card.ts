import { COCKTAILS, HIGHBALL_SPIRITS, type BookDrink, type ServiceMenu, type Whiskey } from '@/lib/menu';


export type Drink = BookDrink | (typeof COCKTAILS)[number];
export type Line = {
  name: string;
  amount: string;
  optional?: boolean;
  detail?: string | null;
  alternatives?: string[];
};
export type Card = {
  name: string;
  by: string;
  icon: string;
  note: string;
  story?: string | null;
  hint?: string;
  glass?: string;
  garnish?: string | null;
  serves?: string;
  book?: string;
  page?: string;
  lines: Line[];
};

export const join = (...words: (string | null | undefined)[]) => words.filter(Boolean).join(' · ');
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const identity = (d: Drink) => ('kind' in d ? 'recipe:' + d.id : d.name);

export function cardFor(drink: Drink, houses: ServiceMenu['houses'], spirit?: string | null, options?: Whiskey[], guest = false): Card {
  if (!('kind' in drink)) {
    const house = houses?.[drink.name];
    const card: Card = house ? {...house,lines:guest ? [] : house.lines || []}
      : {name:drink.name, by:'House drink', icon:drink.glass, note:drink.note, lines:[]};
    if (card.by === 'Daizu · House') card.by = 'House drink';
    const pick = options?.find((w) => w.name === spirit);
    if (pick) {
      if (card.lines.length) card.lines = [{...card.lines[0],name:pick.name},...card.lines.slice(1)];
      if (pick.kind === 'bourbon' && house?.bourbonNote) card.note = house.bourbonNote;
    } else if (drink.name === 'HOUSE HIGHBALL' && card.lines.length === 3) {
      const pair = HIGHBALL_SPIRITS.find((p) => p.id === spirit);
      if (pair) {
        card.lines = [
          {name:pair.id, amount:card.lines[0].amount},
          card.lines[1],
          {name:'fresh ' + pair.citrus + ' juice', amount:card.lines[2].amount},
        ];
        card.garnish = pair.citrus + ' wedge';
      }
    }
    return card;
  }
  const copy = drink.order_card;
  // The approved copy follows the immutable line position. The actual offer
  // determines the amount, omissions and any selected alternative or match.
  const lines = drink.ingredients.map((line, index) => {
    const position = line.position ?? index;
    const label = copy?.labels[position];
    const same = label?.item === line.name;
    return {
      position,
      name: same ? label.name : line.name,
      amount: line.amount,
      optional: line.optional,
      detail: same ? label.detail : line.detail,
      alternatives: same ? label.alternatives : undefined,
    };
  });
  // Water for the drip and hot whiskey is equipment in the cabinet.
  for (const [key, label] of Object.entries(copy?.labels ?? {})) {
    if (label.amount !== undefined && !lines.some((l) => l.position === +key))
      lines.push({
        ...label,
        amount: label.amount,
        position: +key,
        optional: false,
        detail: label.detail,
        alternatives: label.alternatives,
      });
  }
  return {
    name: copy?.name || drink.name,
    by: copy?.by || drink.source_bar || drink.source_book || '',
    note: copy?.note || drink.blurb,
    story: copy?.story,
    book: copy?.book || drink.source_book || '',
    page: copy?.page || drink.source_page || '',
    icon: drink.icon || drink.glass,
    glass: copy?.glass || drink.glassLabel || drink.glass,
    garnish: drink.garnish,
    serves: copy?.serves,
    lines: guest ? [] : lines.sort((a, b) => a.position - b.position),
  };
}

export function catalog(menu: ServiceMenu) {
  const ready = new Map(menu.recipes.map((d) => [d.id, d]));
  const drinks: Drink[] = [
    ...COCKTAILS,
    ...(menu.catalog || []).filter((d) => d.side === 'bar').map((d) => ready.get(d.id) ?? d),
  ];
  return drinks
    .map((d) => {
      const c = cardFor(d, menu.houses);
      const words = normalize(
        [
          c.name,
          d.name,
          c.by,
          c.book,
          c.page,
          ...c.lines.flatMap((l) => [l.name, l.detail, ...(l.alternatives || [])]),
        ].join(' '),
      );
      const reference =
        'kind' in d &&
        (d.order_card?.batch
          ? 'Batch'
          : d.in_rotation === false
            ? 'Set aside'
            : d.check_note
              ? 'Review'
              : '');
      const available = 'kind' in d ? !!d.selection : !menu.off.includes(d.name);
      return { d, c, words, status: reference ? reference + ' · reference only' : available ? 'Ready' : '' };
    })
    .sort((a, b) => a.c.name.localeCompare(b.c.name, 'en', { numeric: true }));
}
