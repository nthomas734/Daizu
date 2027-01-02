// The everyday menu lives here so it's the single source of truth for both
// the customer-facing menu and the barista's recipe view.

export const DRINKS = [
  { name: 'ESPRESSO',   jp: 'エスプレッソ',     price: '$4', note: 'double shot' },
  { name: 'LONG BLACK', jp: 'ロングブラック',   price: '$4', note: 'espresso · hot water' },
  { name: 'AMERICANO',  jp: 'アメリカーノ',     price: '$4', note: 'espresso · water' },
  { name: 'DRIP COFFEE', jp: 'ドリップコーヒー', price: '$4', note: 'hot · pour-over' },
  { name: 'CORTADO',    jp: 'コルタード',       price: '$5', note: 'espresso · steamed milk' },
  { name: 'FLAT WHITE', jp: 'フラットホワイト', price: '$5', note: 'espresso · microfoam' },
  { name: 'CAPPUCCINO', jp: 'カプチーノ',       price: '$5', note: 'espresso · foam' },
  { name: 'LATTE',      jp: 'ラテ',             price: '$6', note: 'espresso · steamed milk' },
] as const;

// shelfDays = how long a homemade batch keeps in the fridge. The barista
// hub logs when each batch was made; /api/notify nags as it runs out.
export const SYRUPS = [
  { id: 'vanilla',    label: 'vanilla',    shelfDays: 14 },
  { id: 'honey',      label: 'honey',      shelfDays: 14 },
  { id: 'raspberry',  label: 'raspberry',  shelfDays: 10, seasonal: true },
  { id: 'strawberry', label: 'strawberry', shelfDays: 10, seasonal: true },
] as const;

// Whole days until a batch made on `madeOn` expires, counted from `today`
// (both YYYY-MM-DD). 0 = expires today, negative = already expired.
export function syrupDaysLeft(madeOn: string, shelfDays: number, today: string): number {
  const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((day(madeOn) - day(today)) / 86_400_000) + shelfDays;
}

export const EXTRAS = [
  { id: 'cinnamon',      label: 'cinnamon' },
  { id: 'vanilla_sugar', label: 'vanilla sugar' },
  { id: 'extra_shot',    label: 'extra shot' },
  { id: 'cocoa',         label: 'cocoa dust' },
] as const;

export const MILKS = [
  { id: 'whole', label: 'whole' },
  { id: 'oat',   label: 'oat' },
] as const;

export const SWEETNESS_LEVELS = [
  { id: 'light',  label: 'light',  pumps: '½ pump'  },
  { id: 'normal', label: 'normal', pumps: '1 pump'  },
  { id: 'extra',  label: 'extra',  pumps: '2 pumps' },
] as const;

export const MILK_DRINKS = ['CORTADO', 'FLAT WHITE', 'CAPPUCCINO', 'LATTE'];

export const NOTE_PLACEHOLDERS = [
  'less ice',
  'extra hot',
  'in the green mug',
  "leave on the counter, i'm on a call",
  'anything else?',
];

// Pump → oz conversion (barista side only — she sees pumps)
export const PUMPS_TO_OZ: Record<string, string> = {
  light:  '¼ oz',
  normal: '½ oz',
  extra:  '1 oz',
};

// Recipe data. Hot and iced flows are different per the user's actual process:
// for iced, syrup goes in first, espresso poured over, seasonings stirred in,
// cold milk added, stirred, then poured over ice. No steaming for iced.
export type Recipe = {
  base: string[];
  hot: string[];
  iced: string[];
  ratio: string;
};

export function brewMethod(two: boolean): Recipe{
 return {
   iced: [], ratio: 'pour-over',
   base:['ground coffee','hot water'],
   hot:[
     two?'Set the filter in the Chemex with the thicker side toward the spout.':'Set the V60 over the cup and fit the filter.',
     'Rinse the filter with hot water and discard the rinse water.',
     'Add the coffee. Wet the grounds evenly and let them bloom.',
     'Pour slowly in circles, then let the coffee drain through.',
     two?'Remove the filter, swirl the Chemex and divide between two cups.':'Lift off the V60 and serve hot.'
   ]
 }
}

export const RECIPES: Record<string, Recipe> = {
  'DRIP COFFEE': brewMethod(false),
  ESPRESSO: {
    base: ['double shot · 18g coffee in, ~2oz out'],
    hot:  ['Pull double shot into warm cup', 'Serve immediately'],
    iced: ['Pull double shot into glass', 'Pour over ice (espresso loses crema)'],
    ratio: '—',
  },
  'LONG BLACK': {
    base: ['double shot · 18g coffee', '2oz hot water'],
    hot:  ['Pour 2oz hot water into cup first', 'Pull double shot directly over water (preserves crema)'],
    iced: ['Pull double shot into glass', 'Add 2oz cold water', 'Pour over ice'],
    ratio: '1 espresso : 1 water',
  },
  AMERICANO: {
    base: ['double shot · 18g coffee', '2oz water'],
    hot:  ['Pull double shot into cup', 'Top with 2oz hot water'],
    iced: ['Pull double shot into glass', 'Add 2oz cold water', 'Pour over ice'],
    ratio: '1 espresso : 1 water',
  },
  CORTADO: {
    base: ['double shot · 18g coffee', '2oz milk'],
    hot:  ['Pull double shot', 'Steam 2oz milk to 130°F (no foam)', 'Pour 1:1'],
    iced: ['Pull double shot into glass', 'Stir in any seasonings', 'Add 2oz cold milk', 'Stir, then pour over ice'],
    ratio: '1 espresso : 1 milk',
  },
  'FLAT WHITE': {
    base: ['double shot · 18g coffee', '4oz milk'],
    hot:  ['Pull double shot', 'Steam 4oz milk to 140°F with thin microfoam', 'Pour low and slow'],
    iced: ['Pull double shot into glass', 'Stir in any seasonings', 'Add 4oz cold milk', 'Stir, then pour over ice'],
    ratio: '1 espresso : 2 milk',
  },
  CAPPUCCINO: {
    base: ['double shot · 18g coffee', '4oz milk'],
    hot:  ['Pull double shot', 'Steam 4oz milk to 150°F with stiff foam', 'Pour to ⅓ espresso, ⅓ milk, ⅓ foam'],
    iced: ['Pull double shot into glass', 'Stir in any seasonings', 'Add 4oz cold milk', 'Stir, then pour over ice'],
    ratio: '1 espresso : 2 milk',
  },
  LATTE: {
    base: ['double shot · 18g coffee', '5oz milk'],
    hot:  ['Pull double shot', 'Steam 5oz milk to 140°F with light microfoam', 'Pour for latte art'],
    iced: ['Pull double shot into glass', 'Stir in any seasonings', 'Add 5oz cold milk', 'Stir, then pour over ice'],
    ratio: '1 espresso : 2.5 milk',
  },
};

export type Pour = {id:number; board_name:string; name:string; note:string; kind:'beer'|'wine'; qty:number};
export type Ingredient = {id:number; name:string; group_name:string; on_hand:boolean; bottle?:string|null; parts?:string[][]; prep?:string[]};
export type Whiskey = { kind: 'rye' | 'bourbon'; label: string; name: string };
export type OrderCard = {
  name: string; by: string; icon: string; note: string; story?: string | null;
  book?: string; page?: string; glass?: string; serves?: string; batch?: boolean;
  labels: Record<string, {item:string; name:string; detail?:string; alternatives?:string[]; amount?:string}>;
};
export type BookDrink = {
 entry?: number;
 order_card?: OrderCard;
 flight?: { label:string; by:string; short:string; menu:string; note:string; story?:string|null; rank:number };
 selection?:string; icon?:string; glassLabel?:string|null; equipment?:(string|{item:string;amount?:string})[]; versionNote?:string;
 in_rotation?:boolean; featured?:number|null;
 id:number; name:string; board_name:string; kind:'recipe'; side:'bar'|'cafe'; glass:string;
 garnish:string|null; method:string[]; source_book:string|null; source_page:string|null;
 source_bar?:string|null; source_address?:string|null; check_note?:string|null;
 blurb:string; base:string|null; tastes:string[]; temp:'hot'|'iced'|'both'|null;
 milk:boolean; style:string|null; espresso:boolean;
 ingredients:(Ingredient & {amount:string; optional:boolean; spirit:boolean; position?:number; detail?:string|null; alternative?:Ingredient; other?:Ingredient; pinned?:boolean})[];
};
export type HouseCard = {
 name: string; by: string; icon: string; note: string; hint?: string; bourbonNote?: string;
 glass?: string; garnish?: string; lines?: { name:string; amount:string; detail?:string|null }[];
};
export type ServiceMenu = {
 houses?: Record<string,HouseCard>;
 whiskey?: Whiskey[];
 specials?:BookDrink[]; pairs?:string[];
 catalog?:BookDrink[];
 away?:{name:string;drinks:string[]}[]; pours:Pour[]; ingredients:Ingredient[]; recipes:BookDrink[]; hosting:boolean; off:string[]; milks:string[]
};
export type Order = {
  guest?:boolean;
  special?: BookDrink | Pour | null;
  missing?: string|null;
  id: number;
  customer: string;
  drink: string;
  temp: 'hot' | 'iced';
  milk: string | null;
  syrups: string[];
  sweetness: string;
  extras: string[];
  notes: string;
  status: 'scheduled' | 'received' | 'brewing' | 'ready' | 'cancelled';
  // Order ahead (lib/ahead.ts): when she wants it, when he saw it, when the
  // machine went on, when it joined the queue, which pings have gone out
  want_at?: string | null;
  seen_at?: string | null;
  on_at?: string | null;
  queued_at?: string | null;
  ahead_sent?: string[];
  push_endpoint?: string | null;
  ready_phrase_jp?: string | null;
  ready_phrase_en?: string | null;
  created_at: string;
  ready_at?: string | null;
  // Bar fields (optional — only set on cocktail orders)
  category?: 'cafe' | 'bar';
  strength?: 'light' | 'standard' | 'strong';
  quantity?: number;
  spirit?: string | null;
};

export type Favorite = {
  subcategory?: string | null;
  id: number;
  label: string;
  drink: string;
  temp: 'hot' | 'iced';
  milk: string | null;
  syrups: string[];
  sweetness: string;
  extras: string[];
  notes: string;
  customer: string;
  category?: 'cafe' | 'bar';
  strength?: 'light' | 'standard' | 'strong';
  quantity?: number;
  spirit?: string | null;
};

export const COLORS = {
  cafe: {
    bg: '#1B3A2F',
    board: '#0A0A0A',
    surface: '#1A1A1A',
    cream: '#F5EDE0',
    tileText: '#FFF8EC',
    brass: '#C8A97E',
    accent: '#A84438',
  },
  bar: {
    bg: '#1A2A3F',
    board: '#0A0A0A',
    surface: '#1A1A1A',
    cream: '#F5EDE0',
    tileText: '#FFF8EC',
    brass: '#C8A97E',
    accent: '#A84438',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// BAR — cocktails
// ─────────────────────────────────────────────────────────────────────────────

// Each cocktail has a `display` field — the truncated string used on the
// 16-char split-flap board. The `name` is the canonical key (used in URLs and DB).
// The `glass` field selects the icon shown on the board.
export type GlassType = 'rocks' | 'highball' | 'coupe';

export const COCKTAILS = [
  { name: 'OLD FASHIONED',  display: 'OLD FASHIONED',  jp: 'オールドファッション',  note: 'rye · bitters · sugar',          glass: 'rocks'    as GlassType },
  { name: 'GIN & TONIC',    display: 'GIN & TONIC',    jp: 'ジントニック',          note: 'gin · tonic · lime',                 glass: 'highball' as GlassType },
  { name: 'DAIQUIRI',       display: 'DAIQUIRI',       jp: 'ダイキリ',              note: 'rum · lime · demerara',              glass: 'coupe'    as GlassType },
  { name: 'ESPRESSO TINI',  display: 'ESPRESSO TINI',  jp: 'エスプレッソティーニ',  note: 'vodka · espresso · mr black',          glass: 'coupe'    as GlassType },
  { name: 'GOLD COAST',     display: 'GOLD COAST',     jp: 'ゴールドコースト',      note: 'rye · honey · lemon · IPA',      glass: 'coupe'    as GlassType },
  { name: 'GARDEN MULE',    display: 'GARDEN MULE',    jp: 'ガーデンミュール',      note: 'gin · hibiscus · ginger · berries',  glass: 'highball' as GlassType },
  { name: 'NEGRONI',        display: 'NEGRONI',        jp: 'ネグローニ',            note: 'gin · campari · sweet vermouth',     glass: 'rocks'    as GlassType },
  { name: 'HOUSE HIGHBALL', display: 'HOUSE HIGHBALL', jp: 'ハウスハイボール',      note: 'your spirit · soda · citrus',        glass: 'highball' as GlassType },
] as const;

// Strength levels affect the base spirit pour (e.g. 1.5 / 2 / 2.5 oz for an Old Fashioned)
export const STRENGTH_LEVELS = [
  { id: 'light',    label: 'light',    note: 'less booze' },
  { id: 'standard', label: 'standard', note: 'as written' },
  { id: 'strong',   label: 'strong',   note: 'extra pour' },
] as const;

// Spirit options for the House Highball — your home bar inventory
export const HIGHBALL_SPIRITS = [
  { id: 'rye',     label: 'rye',     citrus: 'lemon' },
  { id: 'gin',     label: 'gin',     citrus: 'lime'  },
  { id: 'vodka',   label: 'vodka',   citrus: 'lime'  },
  { id: 'rum',     label: 'rum',     citrus: 'lime'  },
] as const;

// Cocktail-specific notes placeholders (rotates through these on the customize screen)
export const COCKTAIL_NOTE_PLACEHOLDERS = [
  'extra dirty',
  'less sweet',
  'big cube please',
  'no garnish',
  'on the rocks',
  'anything else?',
];

// Strength → base pour ounces (used in recipe view to show actual oz to the bartender)
export const STRENGTH_TO_OZ: Record<string, string> = {
  light:    '1.5 oz',
  standard: '2 oz',
  strong:   '2.5 oz',
};

// Cocktail recipes — same shape as coffee RECIPES but with glass + garnish surfaced
export type CocktailRecipe = {
  glass: GlassType;
  glassLabel: string;
  garnish: string;
  ingredients: string[];   // listed at standard strength; bartender adjusts based on order
  steps: string[];
};

export const COCKTAIL_RECIPES: Record<string, CocktailRecipe> = {
  'OLD FASHIONED': {
    glass: 'rocks',
    glassLabel: 'rocks glass, large cube',
    garnish: 'orange peel, expressed',
    ingredients: [
      '2 oz Rittenhouse rye',
      '¼ oz simple syrup (or 1 sugar cube + splash water)',
      '2 dashes Angostura bitters',
      '1 dash orange bitters',
    ],
    steps: [
      'Add sugar, bitters, splash of water to glass; stir to dissolve',
      'Add Rittenhouse rye and one large ice cube',
      'Stir 30 seconds to chill and dilute',
      'Express orange peel over surface, drop in',
    ],
  },
  'GIN & TONIC': {
    glass: 'highball',
    glassLabel: 'highball, lots of ice',
    garnish: 'lime wheel',
    ingredients: [
      '2 oz Tanqueray No. TEN gin',
      '4 oz tonic water',
      '¼ oz fresh lime juice',
    ],
    steps: [
      'Fill highball with ice',
      'Pour gin over ice',
      'Top with tonic',
      'Squeeze lime, drop wheel in',
    ],
  },
  'DAIQUIRI': {
    glass: 'coupe',
    glassLabel: 'chilled coupe',
    garnish: 'lime wheel on rim',
    ingredients: [
      '2 oz Probitas white rum',
      '¾ oz fresh lime juice',
      '½ oz demerara syrup',
    ],
    steps: [
      'Combine all in shaker with ice',
      'Shake hard, 12 seconds',
      'Double-strain into chilled coupe',
      'Lime wheel on rim',
    ],
  },
  'ESPRESSO TINI': {
    glass: 'coupe',
    glassLabel: 'chilled coupe',
    garnish: '3 coffee beans floated on foam',
    ingredients: [
      '2 oz Tito\'s vodka',
      '1 oz fresh espresso',
      '½ oz Mr Black coffee liqueur',
      '¼ oz simple syrup',
    ],
    steps: [
      'Pull a fresh espresso, let cool 60 seconds',
      'Combine all in shaker with ice',
      'Shake very hard, 15 seconds (this builds the foam)',
      'Double-strain into chilled coupe',
      'Float 3 coffee beans on foam',
    ],
  },
  'GOLD COAST': {
    glass: 'coupe',
    glassLabel: 'chilled coupe',
    garnish: 'lemon twist (expressed and discarded)',
    ingredients: [
      '2 oz Rittenhouse rye',
      '¾ oz honey syrup (3:1 honey:water)',
      '¾ oz fresh lemon juice',
      '½ oz hazy IPA (float)',
    ],
    steps: [
      'Combine Rittenhouse rye, honey syrup, lemon in shaker with ice',
      'Shake hard, 12 seconds',
      'Double-strain into chilled coupe',
      'Gently pour IPA over the back of a bar spoon for the float',
      'Express lemon peel, discard',
    ],
  },
  'GARDEN MULE': {
    glass: 'highball',
    glassLabel: 'highball, one large round cube',
    garnish: 'berry skewer + mint sprig',
    ingredients: [
      '2 oz Tanqueray No. TEN gin',
      '4–5 mixed berries (blackberry, raspberry, strawberry)',
      '¾ oz fresh lime juice',
      '2 oz hibiscus ginger beer',
      '1 oz tonic water',
    ],
    steps: [
      'Muddle berries gently in shaker (don\'t pulverize)',
      'Add gin, lime, ice; shake briefly, 8 seconds',
      'Double-strain into highball over one large round cube',
      'Top with hibiscus ginger beer, then tonic',
      'Slap mint sprig, garnish with berry skewer',
    ],
  },
  'NEGRONI': {
    glass: 'rocks',
    glassLabel: 'rocks glass, large cube',
    garnish: 'orange peel, expressed',
    ingredients: [
      '1 oz Tanqueray No. TEN gin',
      '1 oz Campari',
      '1 oz sweet vermouth',
    ],
    steps: [
      'Combine all in mixing glass with ice',
      'Stir 25 seconds',
      'Strain over large cube in rocks glass',
      'Express orange peel, drop in',
    ],
  },
  'HOUSE HIGHBALL': {
    glass: 'highball',
    glassLabel: 'highball, lots of ice',
    garnish: 'citrus to match (lemon for rye; lime for gin, vodka, rum)',
    ingredients: [
      '2 oz spirit (your choice)',
      '4 oz soda water (or topo chico)',
      '¼ oz citrus to match',
    ],
    steps: [
      'Fill highball with ice',
      'Pour spirit',
      'Top with soda',
      'Squeeze citrus, drop wedge in',
    ],
  },
};

// The "ready" phrases: one is picked at random when the bartender taps ready.
// romaji is shown with the meaning, on the confirm screen and in the push,
// because the reading is the point.
export type ReadyPhrase = { jp: string; romaji: string; en: string };

export const CAFE_READY_PHRASES: ReadyPhrase[] = [
  { jp: 'おまたせしました', romaji: 'omatase shimashita', en: 'sorry to keep you waiting' },
  { jp: 'どうぞ',           romaji: 'dōzo',               en: 'here you go' },
  { jp: '召し上がれ',       romaji: 'meshiagare',         en: 'please enjoy' },
  { jp: 'できました',       romaji: 'dekimashita',        en: "it's ready" },
];

export const BAR_READY_PHRASES: ReadyPhrase[] = [
  { jp: '乾杯',             romaji: 'kanpai',             en: 'cheers' },
  { jp: 'どうぞ',           romaji: 'dōzo',               en: 'here you go' },
  { jp: 'お楽しみください', romaji: 'o-tanoshimi kudasai', en: 'please enjoy' },
  { jp: 'できました',       romaji: 'dekimashita',        en: "it's ready" },
];

export function pickReadyPhrase(category: 'cafe' | 'bar' = 'cafe'): ReadyPhrase {
  const pool = category === 'bar' ? BAR_READY_PHRASES : CAFE_READY_PHRASES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** "meshiagare · please enjoy" for a stored phrase (older orders too). */
export function phraseLine(jp?: string | null, en?: string | null): string {
  const romaji = [...CAFE_READY_PHRASES, ...BAR_READY_PHRASES].find((p) => p.jp === jp)?.romaji;
  const meaning = (en || '').replace(/!$/, '');
  if (!romaji) return meaning || 'ready';
  if (!meaning || meaning.toLowerCase() === romaji) return `${romaji} · cheers`;
  return `${romaji} · ${meaning}`;
}
