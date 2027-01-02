import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Load the server-only presentation module under the same harness as ordering.mjs.
function load(file, mocks) {
  const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  new Function('exports', 'require', js)(exports, key => {
    assert.ok(Object.hasOwn(mocks, key), key);
    return mocks[key];
  });
  return exports;
}
const copy = load('components/board/flight-copy.ts', { 'server-only': {} });
const chicago = 'Chicago Cocktails';
const meehan = 'Meehan’s Bartender Manual';
const drink = (id, name, source_book = chicago) => ({
  id, name, source_book, side: 'bar', kind: 'recipe', ingredients: [], selection: 'offer-' + id,
});

test('Browse order follows the approved pairings, independent of IDs and input order', () => {
  const names = ['Paper Plane', 'Gin Gimlet', 'Becky', 'Rhubarbarella', 'The Gilt Bar Old Fashioned',
    'The Ritz Old Fashioned', 'Dear Diary', 'Beatrix Espresso Martini'];
  const rows = names.map((name, i) => drink(800 + i, name)).reverse();
  const original = structuredClone(rows);
  assert.deepEqual(copy.sortFlight(rows).map(d => d.name), names);
  assert.equal(copy.flightCopy(rows[0]).label, 'Espresso Martini');
  assert.deepEqual(rows, original);
});

test('Distinguish same-page variants, actual alternatives, and unrelated recipes sharing a name', () => {
  const variants = ['Tommy’s Margarita · Book', 'Tommy’s Margarita · Julio Bermejo · Restaurant',
    'Hemingway Daiquiri · La Florida · Blended', 'Hemingway Daiquiri · Jim Meehan · Shaken'];
  const rows = variants.map((name, i) => drink(i, name, meehan));
  assert.equal(new Set(rows.map(d => copy.flightCopy(d).short)).size, 4);
  const moneygun = drink(1, 'French 75');
  assert.match(copy.flightCopy(moneygun).menu, /cognac/i);
  assert.match(copy.flightCopy({ ...moneygun, base: 'gin' }).menu, /gin/i);
  assert.equal(copy.flightCopy({ ...drink(18, 'Paper Plane', null), blurb: 'Legacy note' }).menu, 'Legacy note');
});

test('Authenticated service decorates only supplied bar rows and keeps archive and offers separate', async () => {
  const bar = drink(18, 'Paper Plane');
  const cafe = { ...drink(200, 'Coffee'), side: 'cafe' };
  const held = { ...drink(333, 'Hemingway Daiquiri · La Florida · Blended', meehan),
    in_rotation: false, selection: undefined };
  const route = load('app/api/service/route.ts', {
    'next/server': { NextResponse: Response },
    '@/components/board/flight-copy': copy,
    '@/lib/supabase': {},
    '@/lib/service-server': { readService: async (guest, inventory) => {
      assert.equal(guest, false);
      return { recipes: [structuredClone(bar), cafe], ...(inventory ? { catalog: [held] } : {}) };
    } },
  });
  const get = async query => (await route.GET({ nextUrl: new URL('https://example.test/' + query) })).json();
  const menu = await get('');
  assert.equal(menu.catalog, undefined);
  assert.equal(menu.recipes.length, 2);
  assert.equal(menu.recipes[0].selection, bar.selection);
  assert.match(menu.recipes[0].flight.menu, /bourbon/i);
  assert.equal(menu.recipes[1].flight, undefined);
  const archive = await get('?inventory');
  assert.equal(archive.catalog[0].selection, undefined);
  assert.equal(archive.catalog[0].in_rotation, false);
  assert.match(archive.catalog[0].flight.short, /blended/i);
});
