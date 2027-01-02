import type { Ingredient } from './menu';

export type Bottle = Ingredient & {
  checked_at?: string | null;
  opened_on?: string | null;
  level?: string | null;
};
export type Answer = 'have' | 'low' | 'gone';
export const openings = { week: 'This week', month: 'This month', longer: 'Longer' } as const;
export type Opening = keyof typeof openings;

const wine = /\b(vermouths?|lillet|cocchi americano|kina l[’']aéro d[’']or)\b/i;
export function asksOpening(item: Pick<Ingredient, 'name' | 'group_name'>) {
  return (
    wine.test(item.name) ||
    /\b(syrups?|grenadine|orgeat)\b/i.test(item.name) ||
    /^(house )?syrups?$/i.test(item.group_name)
  );
}

export function checkGroup(item: Ingredient) {
  return wine.test(item.name) ? 'WINE AND VERMOUTH' : item.group_name.toUpperCase().replace(/ & /g, ' AND ');
}

export function impactCopy(impact: number) {
  const counts = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  return (
    (counts[impact] ?? impact) +
    (impact === 1 ? " drink on tonight's menu depends on it." : " drinks on tonight's menu depend on it.")
  );
}

const home = 'America/Los_Angeles';
const homeDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: home,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function lastChecked(value?: string | null) {
  if (!value || !Number.isFinite(Date.parse(value))) return 'NEVER';
  return new Date(value)
    .toLocaleDateString('en-US', {
      timeZone: home,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase();
}

// Approximate ages, in household calendar days. Rechecking an existing bottle
// must not move its opening date forward each time the same range is shown.
const ageDays = { week: 3, month: 14, longer: 35 };
export function openingRange(item: Bottle, now = new Date()): Opening | null {
  if (!item.on_hand || !item.opened_on || !asksOpening(item)) return null;
  const age = (Date.parse(homeDate.format(now)) - Date.parse(item.opened_on)) / 86400000;
  if (!Number.isFinite(age) || age < 0) return null;
  return age < 7 ? 'week' : age < 31 ? 'month' : 'longer';
}

function snapshot(item: Omit<Bottle, 'id'>) {
  const { name, group_name, on_hand, checked_at = null, opened_on = null, level = null } = item;
  return { name, group_name, on_hand, checked_at, opened_on, level };
}

export function checkRequest(item: Bottle, answer: Answer, opening: Opening | null) {
  return {
    id: item.id,
    previous: snapshot(item),
    answer,
    opening: answer === 'gone' ? null : opening,
  };
}

function validDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

function validTime(value: unknown) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(value) &&
    validDate(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
  );
}

// Require explicit concurrency tokens, even for a first check. The RPC compares
// these fields, including the identity used for opening eligibility, under lock.
export function checkArguments(body: unknown, now = new Date()) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { id, previous: p, answer, opening } = body as ReturnType<typeof checkRequest>;
  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !p ||
    typeof p.name !== 'string' ||
    !p.name ||
    typeof p.group_name !== 'string' ||
    typeof p.on_hand !== 'boolean' ||
    (p.checked_at !== null && !validTime(p.checked_at)) ||
    (p.opened_on !== null && !validDate(p.opened_on)) ||
    (p.level !== null && !['full', 'half', 'low', 'empty'].includes(p.level)) ||
    !['have', 'low', 'gone'].includes(answer)
  )
    return null;

  const level =
    answer === 'gone'
      ? 'empty'
      : answer === 'low'
        ? 'low'
        : p.on_hand && p.level === 'half'
          ? 'half'
          : 'full';
  let opened: string | null = null;
  if (answer !== 'gone' && asksOpening(p)) {
    if (opening !== 'week' && opening !== 'month' && opening !== 'longer') return null;
    opened =
      openingRange({ id, ...p }, now) === opening
        ? p.opened_on
        : new Date(Date.parse(homeDate.format(now)) - ageDays[opening] * 86400000).toISOString().slice(0, 10);
  } else if (opening !== null) return null;
  return {
    p_id: id,
    p_previous: snapshot(p),
    p_level: level,
    p_opened_on: opened,
  };
}
