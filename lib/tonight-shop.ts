export type ShopLine = {
  id: number;
  name: string;
  amount: string | null;
  have: boolean;
  group_name: string;
  detail?: string | null;
};
export type ShopDrink = { id: number; name: string; lines: ShopLine[]; quick?:string; batches?:string[] };
export type Selection = Pick<ShopLine, 'id' | 'amount' | 'have'> & { count: number };
export type Pending = {
  name: string;
  qty_display: string | null;
  qty_note: string | null;
  meal?: string | null;
  checked?: boolean;
};
type Measure = { value: number; unit: string };
type Need = {
  id: number;
  key: string;
  name: string;
  group: string;
  drinks: string[];
  quantity: Measure | null;
  juice: number;
  measured?: Measure;
  detail: string;
};
export type Difference = { id: number; explanation: string; add: string | null; uncertain: boolean };
export type ShopPreview = { differences: Difference[]; version: string };

// Ounces per fruit. Pool all pours before rounding up and allowing a spare.
const yields = new Map([
  ['lime', 0.9],
  ['lemon', 1.25],
  ['orange', 2],
  ['grapefruit', 3],
]);
const plural = (word: string) =>
  word === 'bunch'
    ? 'bunches'
    : word === 'dash'
      ? 'dashes'
      : word === 'leaf'
        ? 'leaves'
        : word === 'spritz'
          ? 'spritzes'
          : word + 's';
const number = (n: number) => String(Math.round(n * 1000) / 1000);

function singular(s: string) {
  return s.replace(/\b(\S{4,})$/, (w) => {
    if (/(ss|us|is)$/.test(w)) return w;
    if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (/(ches|shes|xes|zes|oes|sses)$/.test(w)) return w.slice(0, -2);
    if (/(eaves|oaves|[^aeiou]ves)$/.test(w)) return w.slice(0, -3) + 'f';
    return w.replace(/s$/, '');
  });
}

// Keep brands and styles distinct. Only fold known fresh forms and equivalents.
export function groceryKey(name: string) {
  const key = singular(
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’‘".“”]/g, '')
      .replace(/&/g, ' and ')
      .replace(/[\s‐‑–—-]+/g, ' ')
      .trim(),
  );
  const citrus = key.match(
    /^(?:fresh(?:ly squeezed)? |persian (?:\(also known as tahiti\) )?)?(lime|lemon|orange|grapefruit)(?: juice| wedge| peel| wheel| twist| shell| disk)?$/,
  );
  if (citrus) return citrus[1];
  if (/^(fresh )?mint( leaf| sprig)?$/.test(key)) return 'mint';
  if (/^cucumber (slice|spear|wheel)$/.test(key)) return 'cucumber';
  if (/^(club soda|soda water)$/.test(key)) return 'soda water';
  if (/^(whole |large |large organic )?egg( white)?$/.test(key)) return 'egg';
  if (/^(dried|dehydrated) lemon (wheel|slice|round)$/.test(key)) return 'dehydrated lemon wheel';
  return key;
}

const fractions: Record<string, string> = {
  '¼': '1/4',
  '½': '1/2',
  '¾': '3/4',
  '⅓': '1/3',
  '⅔': '2/3',
  '⅛': '1/8',
  '⅜': '3/8',
  '⅝': '5/8',
  '⅞': '7/8',
  '⅕': '1/5',
  '⅖': '2/5',
  '⅗': '3/5',
  '⅘': '4/5',
  '⅙': '1/6',
  '⅚': '5/6',
};
function parse(text: string): Measure | null {
  const raw = text
    .toLowerCase()
    .replace(/[¼½¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]/g, (c) => ' ' + fractions[c])
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '');
  const match = raw.match(/^(?:(?:(\d+) )?(\d+)\/(\d+)|(\d*\.?\d+))\s*([a-z ]*)$/);
  if (!match) return null;
  const value = match[4] ? Number(match[4]) : Number(match[1] || 0) + Number(match[2]) / Number(match[3]);
  if (!(value > 0 && value <= 100000)) return null;
  const unit = singular(match[5]);
  if (/^(oz|fl oz|fluid ounce|ounce)$/.test(unit)) return { value, unit: 'oz' };
  if (/^(tsp|teaspoon|barspoon)$/.test(unit)) return { value: value / 6, unit: 'oz' };
  if (/^(tbsp|tablespoon)$/.test(unit)) return { value: value / 2, unit: 'oz' };
  if (unit === 'cup') return { value: value * 8, unit: 'oz' };
  if (unit === 'ml') return { value: value / 29.57353, unit: 'oz' };
  return { value, unit };
}

export function quantityText(m: Measure | null) {
  if (!m) return 'Check amount';
  const unit =
    m.value > 1 && !['', 'oz', 'g', 'kg', 'lb', 'small'].includes(m.unit) ? plural(m.unit) : m.unit;
  return (number(m.value) + ' ' + unit).trim();
}

function measure(line: ShopLine, key: string, count: number): Measure | null {
  const raw = (line.amount ?? '')
    .replace(/^\d+\s*(?:–|-|to)\s*(?=\d)/i, '')
    .replace(/ (?:by volume|\([^()]+\))$/i, '')
    .replace('rounded ', '');
  const m = parse(raw);
  if (!m) return null;
  m.value *= count;
  if (yields.has(key) && ['', key, 'whole', 'piece'].includes(m.unit)) m.unit = '';
  if (yields.has(key) && m.unit !== '' && m.unit !== 'oz') return null;
  if (key === 'mint' && !m.unit) m.unit = /sprig/i.test(line.name) ? 'sprig' : 'leaf';
  if (key === 'egg' && m.unit === 'oz' && /white/i.test(line.name)) m.unit = '';
  // Only known units may be written to a shopping note.
  return /^(oz|dash|drop|spritz|bottle|bunch|sprig|leaf|piece|slice|can|bag|g|kg|lb|small|)$/.test(m.unit)
    ? m
    : null;
}

export function shopNeeds(lines: (ShopLine & { count: number; drink?: string })[]) {
  const have = new Set<string>();
  const groups = new Map<string, Need>();
  for (const line of lines) {
    if (line.have) {
      have.add(line.name);
      continue;
    }
    if (['Essentials', 'Prep'].includes(line.group_name)) continue;
    const key = groceryKey(line.name);
    const name = yields.has(key)
      ? plural(key)
      : key === 'egg'
        ? 'eggs'
        : ['mint', 'soda water', 'cucumber'].includes(key)
          ? key
          : line.name;
    const row: Need = groups.get(key) ?? {
      key,
      name: name[0].toUpperCase() + name.slice(1),
      id: line.id,
      group: line.group_name,
      quantity: { value: 0, unit: '' },
      drinks: [],
      detail: '',
      juice: 0,
    };
    if (line.drink) {
      const source = line.count > 1 && /^[a-z]+[aio]$/i.test(line.drink) ? plural(line.drink) : line.drink;
      if (!row.drinks.includes(source)) row.drinks.push(source);
    }
    const m = measure(line, key, line.count);
    if (m && yields.has(key) && m.unit === 'oz') row.juice += m.value;
    else if (m && row.quantity && (!row.quantity.value || row.quantity.unit === m.unit))
      row.quantity = { value: row.quantity.value + m.value, unit: m.unit };
    else row.quantity = null;
    groups.set(key, row);
  }

  const needs = [...groups.values()];
  for (const row of needs) {
    let m = row.quantity;
    if (m && row.juice) {
      const whole = Math.ceil(m.value);
      m = { value: whole + Math.ceil(row.juice / yields.get(row.key)! - 1e-8) + 1, unit: '' };
      row.detail =
        'About ' +
        number(row.juice) +
        ' oz of juice, plus ' +
        (whole ? whole + ' whole and ' : '') +
        'one spare';
    } else if (m && yields.has(row.key)) m.value = Math.ceil(m.value);
    if (m && ['soda water', 'mint'].includes(row.key)) row.measured = m;
    if (m && row.key === 'mint' && ['leaf', 'sprig'].includes(m.unit))
      m = { value: Math.ceil(m.value / (m.unit === 'leaf' ? 20 : 5)), unit: 'bunch' };
    if (m && row.key === 'soda water' && m.unit === 'oz' && m.value <= 8) m = { value: 1, unit: 'small' };
    if (m && row.key === 'egg' && !m.unit) m.value = Math.ceil(m.value);
    row.quantity = m;
    if (!row.detail) row.detail = row.drinks.join(', ');
  }
  return {
    needs: needs.sort((a, b) => Number(b.group === 'Fresh') - Number(a.group === 'Fresh')),
    have: [...have],
  };
}

function pendingAmount(row: Pending, need: Need, quantity: Measure | null) {
  const raw = (row.qty_display?.trim() || row.qty_note?.trim() || '').replace(/^Daizu\s*·\s*/i, '');
  // Dashi buyDisplay: "3 tbsp (2 limes)". Count these once, never both units.
  const pack = raw.match(/\((\d+) (limes?|lemons?|oranges?|grapefruits?)\)$/i);
  if (pack && groceryKey(pack[2]) === need.key) return Number(pack[1]);
  const m = parse(raw);
  if (!m || !quantity) return null;
  if (['each', 'whole', 'piece', 'count', 'medium', 'large'].includes(m.unit) || m.unit === need.key)
    m.unit = '';
  if (!m.unit && /mint leaves/i.test(row.name)) m.unit = 'leaf';
  if (!m.unit && /mint sprigs?/i.test(row.name)) m.unit = 'sprig';
  if (
    m.unit === '' &&
    /\b(juice|leaves|sprigs?|slices?|wedges?)\b/i.test(row.name) &&
    !/\b(limes?|lemons?|oranges?|grapefruits?)$/i.test(raw)
  )
    return null;
  if (m.unit !== quantity.unit) return null;
  return m.value;
}

export function compareShop(needs: Need[], pending: Pending[]): Difference[] {
  const open = new Map<string, Pending[]>();
  for (const row of pending) {
    if (row.checked) continue;
    const key = groceryKey(row.name);
    if (!open.has(key)) open.set(key, []);
    open.get(key)!.push(row);
  }
  return needs.map((need) => {
    const { id } = need;
    let quantity = need.quantity;
    const rows = open.get(need.key) ?? [];
    if (!rows.length) return { id, explanation: '', add: quantityText(quantity), uncertain: false };
    let amounts = rows.map((row) => pendingAmount(row, need, quantity));
    // A small mixer or a bunch can also be listed as ounces or leaves.
    // Compare those with the actual recipe measure, never a guessed pack size.
    if (amounts.includes(null) && need.measured) {
      quantity = need.measured;
      amounts = rows.map((row) => pendingAmount(row, need, quantity));
    }
    const name = need.name.toLowerCase();
    const meal = rows.length === 1 && rows[0].meal ? ' for ' + rows[0].meal : '';
    if (!quantity || amounts.includes(null)) {
      const notes = rows
        .map((r) => r.qty_display?.trim() || r.qty_note?.trim() || 'amount unknown')
        .join(', ');
      return {
        id,
        explanation:
          need.name + ' (' + notes + ')' + meal + '. Check the amount in Dashi. Daizu skips this item.',
        add: null,
        uncertain: true,
      };
    }
    const total = (amounts as number[]).reduce((a, b) => a + b, 0);
    const unit = quantity.unit;
    const remaining = Math.ceil((quantity.value - total) * 1000 - 1e-7) / 1000;
    const add = remaining > 0 ? quantityText({ value: remaining, unit }) : null;
    const label = total === 1 && (yields.has(need.key) || need.key === 'egg') ? need.key : name;
    const explanation =
      quantityText({ value: total, unit }) +
      ' ' +
      label +
      meal +
      '. ' +
      (add ? 'Daizu adds ' + add + ', not ' + quantityText(quantity) + '.' : 'No more needed.');
    return { id, explanation, add, uncertain: false };
  });
}
