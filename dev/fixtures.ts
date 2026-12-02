// DEV ONLY. Break-ui fixtures for the hub (queue, order ahead, beans).
// `?data=demo|worst|empty|one|huge` on a page (or the daizu_dev_data cookie
// the toggle sets) makes GET /api/orders, /api/beans and /api/mornings
// return these rows instead of Supabase's. Never active in production:
// devData() returns null there, so the routes fall through to the database.
//
// Rows are shaped exactly like the real ones (Order in lib/menu.ts, Bean /
// Shot in lib/beans.ts, RoosRecord in lib/supply.ts, Mornings in
// lib/ahead.ts). Limits: every text column on daizu_orders / daizu_beans /
// daizu_shots is plain `text` with no CHECK on length (SCHEMA-SYNC.sql);
// only the POS note input has maxLength 140; the customer's notes textarea
// and name input have none.

import type { NextRequest } from 'next/server';
import type { Order } from '@/lib/menu';
import type { Bean, Shot } from '@/lib/beans';
import { homeDate } from '@/lib/beans';
import type { RoosRecord } from '@/lib/supply';
import { addDays } from '@/lib/supply';
import { homeTime, MORNINGS_DEFAULT, type Mornings } from '@/lib/ahead';

export const DEV_DATA_MODES = ['demo', 'worst', 'empty', 'one', 'huge'] as const;
export type DevData = (typeof DEV_DATA_MODES)[number];
export const DEV_DATA_COOKIE = 'daizu_dev_data';

const isMode = (v: string | null | undefined): v is DevData => !!v && (DEV_DATA_MODES as readonly string[]).includes(v);

/** The fixture set this request asks for, or null (real data). Dev only. */
export function devData(req: NextRequest): DevData | null {
  if (process.env.NODE_ENV === 'production') return null;
  const own = req.nextUrl.searchParams.get('data');
  if (own === 'live') return null;
  if (isMode(own)) return own;
  try {
    const ref = req.headers.get('referer');
    const fromPage = ref ? new URL(ref).searchParams.get('data') : null;
    if (fromPage === 'live') return null;
    if (isMode(fromPage)) return fromPage;
  } catch {}
  const c = req.cookies.get(DEV_DATA_COOKIE)?.value;
  return isMode(c) ? c : null;
}

// ── helpers ─────────────────────────────────────────────────────────────────
const MIN = 60_000;
const ago = (min: number) => new Date(Date.now() - min * MIN).toISOString();
const tomorrowAt = (hhmm: string) => new Date(homeTime(addDays(homeDate(), 1), hhmm)).toISOString();

let nextId = 9000;
function order(o: Partial<Order> & Pick<Order, 'drink'>): Order {
  const bar = o.category === 'bar';
  return {
    id: nextId++,
    customer: 'Dez',
    temp: bar ? (null as unknown as 'hot') : 'hot',
    milk: null,
    syrups: [],
    sweetness: bar ? (null as unknown as string) : 'normal',
    extras: [],
    notes: '',
    status: 'received',
    want_at: null, seen_at: null, on_at: null, queued_at: null, ahead_sent: [],
    push_endpoint: null, ready_phrase_jp: null, ready_phrase_en: null,
    created_at: ago(3),
    ready_at: null,
    category: 'cafe',
    strength: bar ? 'standard' : undefined,
    quantity: 1,
    spirit: null,
    ...o,
  };
}

// ── orders ──────────────────────────────────────────────────────────────────
export function devOrders(mode: DevData): Order[] {
  nextId = 9000;
  if (mode === 'empty') return [];

  if (mode === 'demo') {
    return [
      order({ drink: 'LATTE', milk: 'oat', notes: 'extra hot please', created_at: ago(2) }),
      order({ drink: 'GOLD COAST', category: 'bar', customer: 'bar', created_at: ago(6), status: 'brewing' }),
      order({ drink: 'FLAT WHITE', status: 'scheduled', want_at: tomorrowAt('07:30'), created_at: ago(30), milk: 'whole' }),
      order({ drink: 'ESPRESSO', status: 'ready', created_at: ago(90), ready_at: ago(80) }),
    ];
  }

  if (mode === 'one') {
    return [
      order({ drink: 'CORTADO', milk: 'whole', created_at: ago(1) }),
      order({ drink: 'LATTE', milk: 'oat', status: 'scheduled', want_at: tomorrowAt('07:30'), seen_at: ago(5), created_at: ago(20) }),
    ];
  }

  if (mode === 'huge') {
    // A party: every drink on the menu, twice, still open at the end of the night
    const drinks = ['OLD FASHIONED', 'GIN & TONIC', 'DAIQUIRI', 'ESPRESSO TINI', 'GOLD COAST', 'GARDEN MULE', 'NEGRONI', 'HOUSE HIGHBALL'];
    const names = ['Aleksandra Wiśniewska-Kowalczyk', 'Jo', 'Christopher Alexander Montgomery III', 'bar', 'Seán O’Brien-Ó Súilleabháin', 'Konstantin Oberhauser-Wettstein', 'Đặng Thị Ngọc Hân', 'Dez'];
    const rows: Order[] = [];
    for (let i = 0; i < 40; i++) {
      rows.push(order({
        drink: drinks[i % drinks.length], category: 'bar', customer: names[i % names.length],
        strength: (['light', 'standard', 'strong'] as const)[i % 3], quantity: (i % 4) + 1,
        spirit: drinks[i % drinks.length] === 'HOUSE HIGHBALL' ? 'rye' : null,
        notes: i % 3 === 0 ? 'less ice, no garnish — and could the second one be a little lighter' : '',
        status: i % 5 === 0 ? 'brewing' : 'received', created_at: ago(200 - i * 4),
      }));
    }
    rows.push(order({ drink: 'LATTE', milk: 'oat', status: 'scheduled', want_at: tomorrowAt('07:30'), created_at: ago(15) }));
    rows.push(order({ drink: 'CAPPUCCINO', milk: 'whole', customer: 'Christopher Alexander Montgomery III', status: 'scheduled', want_at: tomorrowAt('08:00'), created_at: ago(12) }));
    return rows;
  }

  // worst
  return [
    // Oldest: a 4× highball from the POS, note at the POS's 140-char max
    order({
      drink: 'HOUSE HIGHBALL', category: 'bar', customer: 'Konstantin Oberhauser-Wettstein', strength: 'strong', quantity: 4, spirit: 'rye',
      notes: 'two rye, two gin: the gin ones are for Seán and Aleksandra. light ice on all four, lemon peel not lime, and no straw in the one for Jo pls',
      created_at: ago(23 * 60 + 40),
    }),
    // From her phone: every cafe option at once, a note with a newline, no length limit
    order({
      drink: 'LATTE', customer: 'Aleksandra Wiśniewska-Kowalczyk', temp: 'iced', milk: 'oat',
      syrups: ['vanilla', 'honey', 'raspberry'], sweetness: 'extra', extras: ['cinnamon', 'vanilla_sugar', 'extra_shot', 'cocoa'],
      notes: 'can you do the leaf again like sunday’s? 🍃\nand half-caf if the decaf bag is open, otherwise regular is fine. the big blue mug from Kanazawa, not the small white one, thank you!! ♡',
      created_at: ago(26),
    }),
    // Bar, mixing, POS default name
    order({ drink: 'ESPRESSO TINI', category: 'bar', customer: 'bar', status: 'brewing', created_at: ago(14) }),
    // A morning order that just moved into the queue: created yesterday, queued now
    order({ drink: 'CORTADO', customer: 'Jo', milk: 'whole', status: 'brewing', notes: '   ', created_at: ago(11 * 60), queued_at: ago(1), want_at: ago(-7), seen_at: ago(10 * 60), on_at: ago(25) }),
    order({ drink: 'AMERICANO', customer: 'Đặng Thị Ngọc Hân', extras: ['extra_shot'], sweetness: 'light', created_at: ago(5) }),
    // An extra the menu no longer has, an unbreakable URL in the note
    order({ drink: 'FLAT WHITE', customer: '王秀英', milk: 'whole', extras: ['brown_sugar_foam'],
      notes: 'like this one → https://example.com/p/IMG_20261130_081522_HDR_portrait_edited.HEIC', created_at: ago(0.2) }),
    order({ drink: 'NEGRONI', category: 'bar', status: 'ready', created_at: ago(300), ready_at: ago(290) }),
    order({ drink: 'LATTE', status: 'cancelled', created_at: ago(40) }),

    // For the morning
    // 1. Not answered yet, and early enough to get him up before his usual
    order({
      drink: 'CAPPUCCINO', customer: 'Aleksandra Wiśniewska-Kowalczyk', milk: 'oat', status: 'scheduled',
      want_at: tomorrowAt('05:45'), created_at: ago(90),
      notes: 'flight’s at 8:10 so the car comes at 6:15! oat please, and if you can, a second one in the travel mug for the drive',
    }),
    // 2. Seen, machine on late, minutes behind
    order({ drink: 'FLAT WHITE', customer: 'Christopher Alexander Montgomery III', milk: 'whole', status: 'scheduled',
      want_at: ago(-35), seen_at: ago(10 * 60), on_at: ago(5), created_at: ago(12 * 60) }),
    // 3. Seen, waiting for "it's on", her name only one letter
    order({ drink: 'ESPRESSO', customer: 'J', status: 'scheduled', want_at: tomorrowAt('09:00'), seen_at: ago(30), created_at: ago(45) }),
  ];
}

// ── mornings ────────────────────────────────────────────────────────────────
export function devMornings(mode: DevData): Mornings {
  // Worst: the slowest settings the form allows that still read as real
  if (mode === 'worst' || mode === 'huge') return { on: true, upWeekday: '06:30', upWeekend: '07:30', warmup: 35, shot: 4, milk: 12 };
  return MORNINGS_DEFAULT;
}

// ── beans ───────────────────────────────────────────────────────────────────
type BeansPayload = { hopper: Bean | null; shots: Shot[]; bags: Bean[]; keyShots: Shot[]; roos: RoosRecord | null };

function bean(b: Partial<Bean> & Pick<Bean, 'id' | 'name'>): Bean {
  return {
    roaster: 'RoosRoast', roast_date: null, bag_grams: 340, note: null, in_hopper: false,
    opened_on: null, finished_on: null, next_step: null, created_at: ago(60 * 24 * 30), ...b,
  };
}
let shotId = 50000;
function shot(beanId: number, s: Partial<Shot>): Shot {
  return {
    id: shotId++, bean_id: beanId, order_id: null, pulled_at: ago(60), grind: 12, dose_g: 18, beans_in_g: null,
    yield_g: 36, seconds: 28, pressure_seconds: null, after_eco: false, taste: null, body: null, is_recipe: false, note: null, ...s,
  };
}
const daysAgo = (d: number) => ago(d * 24 * 60);
const isoDay = (d: number) => addDays(homeDate(), -d);

export function devBeans(mode: DevData): BeansPayload {
  shotId = 50000;
  if (mode === 'empty') return { hopper: null, shots: [], bags: [], keyShots: [], roos: null };

  if (mode === 'demo') {
    const h = bean({ id: 1, name: 'Lobster Butter Love', roast_date: isoDay(12), opened_on: isoDay(6), in_hopper: true });
    const shots = [
      shot(1, { pulled_at: daysAgo(0.1), grind: 12.25, seconds: 29, taste: 'balanced', is_recipe: true }),
      shot(1, { pulled_at: daysAgo(1), grind: 12.25, seconds: 30, order_id: 11 }),
      shot(1, { pulled_at: daysAgo(2), grind: 12, seconds: 26, taste: 'sour' }),
      shot(1, { pulled_at: daysAgo(3), grind: 12.5, seconds: 33, taste: 'bitter' }),
      shot(1, { pulled_at: daysAgo(4), grind: 12.25, seconds: 28, order_id: 9 }),
      shot(1, { pulled_at: daysAgo(5), grind: 12.25, seconds: 29 }),
    ];
    const roos: RoosRecord = { checkedAt: ago(30), scheduled: [isoDay(-10)], orders: [
      { number: '#4821', item: 'Lobster Butter Love', size: '12 oz', confirmedAt: daysAgo(2), shippedAt: daysAgo(1), outAt: null, deliveredAt: null, estimate: null },
    ] };
    return { hopper: h, shots, bags: [h], keyShots: shots.filter((s) => s.is_recipe || s.taste === 'balanced'), roos };
  }

  if (mode === 'one') {
    const h = bean({ id: 1, name: 'Holy Moly', roast_date: isoDay(1), opened_on: isoDay(0), in_hopper: true });
    const shots = [shot(1, { pulled_at: ago(20), order_id: 12, seconds: 31 })];
    return { hopper: h, shots, bags: [h], keyShots: [], roos: null };
  }

  if (mode === 'huge') {
    // A 5 lb bag, every shot logged for four months, no roast date (so rows say "shot N")
    const h = bean({ id: 1, name: 'Dark Knight Espresso', bag_grams: 2268, opened_on: isoDay(120), in_hopper: true,
      next_step: JSON.stringify({ text: 'Go a quarter finer: it ran fast and tasted sour.', grind: 11.75, dose: 18, yield: 36 }) });
    const shots = Array.from({ length: 118 }, (_, i) => shot(1, {
      pulled_at: daysAgo(i), grind: 11.75 + (i % 3) * 0.25, seconds: 24 + (i % 9), dose_g: 18, beans_in_g: 18.4,
      taste: i % 4 === 0 ? 'sour' : null, order_id: i % 2 ? 2000 + i : null,
    }));
    const bags = Array.from({ length: 100 }, (_, i) => bean({ id: 100 + i, name: i % 2 ? 'Dark Knight Espresso' : 'Lobster Butter Love', finished_on: isoDay(130 + i * 14) }));
    const keyShots = bags.map((b) => shot(b.id, { is_recipe: true, taste: 'balanced', pulled_at: daysAgo(140 + b.id) }));
    return { hopper: h, shots, bags: [h, ...bags], keyShots, roos: null };
  }

  // worst: dialing in a long-named bag with no roast date; 340g, 19 shots
  // logged over 40 days so the bag "should be empty"; last shot 12 days ago;
  // next shot carried over at the Niche's fine steps; the next bag shipped
  // but Home last read the emails 9 days ago.
  const NAME = 'Finca El Paraíso Lychee Thermal Shock Double Anaerobic';
  const h = bean({
    id: 1, name: NAME, roaster: 'RoosRoast Coffee · Ann Arbor', bag_grams: 340, opened_on: isoDay(40), in_hopper: true,
    next_step: JSON.stringify({ text: 'Go a quarter finer and keep the dose: it ran fast and tasted sour, so the water went through before it pulled out the sweetness.', grind: 15.15, dose: 18.25, yield: 40.5 }),
  });
  const shots: Shot[] = [
    shot(1, { pulled_at: daysAgo(12), grind: 15.15, dose_g: 18.25, beans_in_g: 18.65, yield_g: 40.5, seconds: 58, pressure_seconds: 14, taste: 'bitter' }),
    shot(1, { pulled_at: daysAgo(13), grind: null, dose_g: 18, beans_in_g: 18.4, yield_g: null, seconds: null, order_id: 88123 }),
    shot(1, { pulled_at: daysAgo(14), grind: 16.85, dose_g: 17.75, beans_in_g: 18.2, yield_g: 52.25, seconds: 9, taste: 'sour' }),
    shot(1, { pulled_at: daysAgo(15), grind: 15.5, dose_g: 18, beans_in_g: 18.4, yield_g: 36, seconds: 31, taste: 'balanced' }),
    ...Array.from({ length: 15 }, (_, i) => shot(1, { pulled_at: daysAgo(16 + i * 1.5), grind: 15.25 + (i % 3) * 0.25, dose_g: 18, beans_in_g: 18.4, yield_g: 36, seconds: 20 + i, order_id: i % 2 ? 87000 + i : null })),
  ];
  const old1 = bean({ id: 2, name: NAME, roast_date: isoDay(400), finished_on: isoDay(370) });
  const old2 = bean({ id: 3, name: `${NAME} 🍒`, roast_date: isoDay(200), finished_on: isoDay(180) });
  const keyShots = [
    shot(2, { is_recipe: true, taste: 'balanced', grind: 14.85, dose_g: 18.25, yield_g: 38.5, seconds: 33, pulled_at: daysAgo(390) }),
    shot(3, { is_recipe: true, taste: 'balanced', grind: 15.15, dose_g: 18, yield_g: 36, seconds: 29, pulled_at: daysAgo(190) }),
  ];
  const roos: RoosRecord = {
    checkedAt: daysAgo(9), scheduled: [],
    orders: [{ number: '#100482', item: `${NAME} 🍒 — Holiday Limited Release`, size: '5 lb', confirmedAt: daysAgo(10), shippedAt: daysAgo(9.5), outAt: null, deliveredAt: null, estimate: null }],
  };
  return { hopper: h, shots, bags: [h, old1, old2], keyShots, roos };
}

/** The more tab's numbers (GET /api/stats). Worst: five-digit count, long favorite. */
export function devStats(mode: DevData) {
  if (mode === 'empty') return { made: 0, firstOrder: null, busiest: null, favorite: null, hot: 0, iced: 0, cocktails: 0, milks: {}, kisses: 0 };
  if (mode === 'one') return { made: 1, firstOrder: '2026-11-30', busiest: { day: '2026-11-30', drinks: 1 }, favorite: { drink: 'LATTE', count: 1 }, hot: 1, iced: 0, cocktails: 0, milks: { whole: 1 }, kisses: 1 };
  if (mode === 'demo') return { made: 1284, firstOrder: '2025-04-02', busiest: { day: '2025-11-08', drinks: 11 }, favorite: { drink: 'LATTE', count: 412 }, hot: 702, iced: 118, cocktails: 464, milks: { whole: 380, oat: 211 }, kisses: 96 };
  return { made: 18406, firstOrder: '2019-01-01', busiest: { day: '2025-12-31', drinks: 64 }, favorite: { drink: 'ESPRESSO MARTINI', count: 3112 }, hot: 9120, iced: 2210, cocktails: 7076, milks: { whole: 5012, oat: 3920 }, kisses: 12044 };
}

/** What's 86'd (GET /api/out-of-stock). Worst: more than the board shows. */
export function devOutOfStock(mode: DevData) {
  if (mode === 'empty' || mode === 'demo') return { drinks: mode === 'demo' ? ['ESPRESSO TINI'] : [], milks: mode === 'demo' ? ['oat'] : [], syrups: [] };
  if (mode === 'one') return { drinks: [], milks: ['oat'], syrups: [] };
  return { drinks: ['ESPRESSO TINI', 'FLAT WHITE', 'HOUSE HIGHBALL'], milks: ['oat'], syrups: ['raspberry', 'strawberry'] };
}
