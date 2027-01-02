import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EXTRA_STOCK, stockRule } from '../lib/stock-rules.ts';

const pour = { role: 'pour' };

test('Position and exact name distinguish garnishes from required ingredients', () => {
  assert.equal(stockRule(87, 3, 'olive').role, 'garnish');
  assert.deepEqual(stockRule(87, 3, 'Olive oil'), pour);
  assert.equal(stockRule(87, 1, 'Dolin dry vermouth').role, 'pour');
  assert.equal(stockRule(68, 6, 'cucumber wheel').role, 'pour');
  assert.equal(stockRule(68, 7, 'cucumber wheel').role, 'garnish');
  assert.equal(stockRule(59, 4, 'cucumber slices').role, 'pour');
  assert.equal(stockRule(13, 1, 'Cucumber').role, 'pour');
  assert.equal(stockRule(50, 2, 'fresh dill').role, 'pour');
  assert.equal(stockRule(50, 3, 'fresh dill').role, 'garnish');
  assert.equal(stockRule(71, 4, 'mint leaves').role, 'pour');
  assert.equal(stockRule(71, 5, 'mint sprig').role, 'garnish');
  assert.equal(stockRule(0, 0, 'Raspberries').role, 'pour');
  assert.equal(stockRule(60, 4, 'Raspberries').role, 'garnish');
  assert.equal(stockRule(120, 4, 'kosher salt').role, 'garnish');
  assert.equal(stockRule(106, 2, 'lime disk').role, 'pour');
  assert.equal(stockRule(17, 4, 'Dehydrated lemon wheel').role, 'garnish');
});

test('Bitters can be a pour, dash or decoration', () => {
  assert.equal(stockRule(28, 1, 'Peychaud’s bitters').role, 'pour');
  assert.equal(stockRule(99, 2, 'Peychaud’s bitters').role, 'dash');
  assert.equal(stockRule(32, 7, 'Peychaud’s bitters').role, 'garnish');
  assert.equal(stockRule(42, 7, 'Angostura bitters').role, 'dash');
  assert.equal(stockRule(127, 4, 'Angostura bitters').role, 'garnish');
});

test('Herbsaint only covers eligible uses of absinthe or pastis', () => {
  for (const [entry, position, name, equivalent] of [
    [78, 4, 'Vieux Pontarlier absinthe', 'Absinthe'],
    [99, 4, 'Jade Nouvelle Orleans absinthe', 'Absinthe'],
    [122, 3, 'Pernod', 'Pernod pastis'],
  ]) {
    const result = stockRule(entry, position, name);
    assert.equal(result.role, 'rinse');
    assert.equal(result.equivalent, equivalent);
    assert.equal(result.standIn.name, 'Herbsaint');
    assert.match(result.standIn.note, /rinse/);
    assert.equal(stockRule(entry, position + 1, name).standIn, undefined);
  }
  // Both are measured pours in the inventory, including the smaller one.
  for (const args of [
    [65, 1, 'Vieux Pontarlier absinthe'],
    [100, 4, 'Pernod absinthe'],
  ]) {
    assert.deepEqual(stockRule(...args), { ...pour, equivalent: 'Absinthe' });
  }
  assert.equal(stockRule(102, 4, 'Bitter Truth Pimento Dram allspice liqueur').standIn, undefined);
});

test('The Campari option is limited to a single Aperol line', () => {
  const { standIn } = stockRule(17, 1, 'Aperol');
  assert.equal(standIn.name, 'Campari');
  assert.match(standIn.note, /0\.5 oz/);
  assert.deepEqual(stockRule(17, 0, 'Aperol'), pour);
  assert.deepEqual(stockRule(17, 1, 'Campari'), pour);
  for (const entry of [14, 23, 30, 44, 62]) assert.deepEqual(stockRule(entry, 1, 'Aperol'), pour);
});

test('Equivalent bottles stay distinct from stand-ins and specialty products', () => {
  for (const [entry, position, name, equivalent] of [
    [70, 0, 'rum', 'White rum'],
    [71, 0, 'Caña Brava 3-year-old rum', 'White rum'],
    [107, 0, 'Bacardi Heritage white rum', 'White rum'],
    [114, 1, 'Bacardi 8-year rum', 'Aged rum'],
    [110, 0, 'Buffalo Trace bourbon whiskey', 'Bourbon'],
    [100, 1, 'Bruichladdich Octomore Scotch whisky', 'Peated Scotch'],
    [96, 0, 'Compass Box Oak Cross blended malt Scotch whisky', 'Blended Scotch'],
    [102, 0, 'Laird’s applejack', 'Apple brandy'],
    [130, 0, 'Laird’s apple brandy', 'Apple brandy'],
    [75, 2, 'Martini Rosso vermouth', 'Sweet vermouth'],
    [57, 0, 'Noilly Prat dry vermouth', 'Dry vermouth'],
    [62, 1, 'Follador prosecco', 'Sparkling wine'],
    [71, 2, 'Meehan’s simple syrup', 'Simple syrup'],
  ])
    assert.deepEqual(stockRule(entry, position, name), { ...pour, equivalent });
  assert.deepEqual(stockRule(5, 0, 'White rum'), pour);
  assert.deepEqual(stockRule(71, 0, 'rum'), pour);
  assert.deepEqual(stockRule(119, 2, 'Proprietary agave syrup'), pour);
  assert.deepEqual(stockRule(118, 2, 'Agave syrup'), pour);
  assert.deepEqual(stockRule(12, 0, 'Chartreuse V.E.P. Green'), pour);
  assert.deepEqual(stockRule(85, 1, 'Lime cordial'), pour);
});

test('One jar covers all cherry labels without supplying the liqueur', () => {
  assert.deepEqual(stockRule(21, 5, 'Brandied cherries'), { role: 'garnish' });
  for (const [entry, position, name] of [
    [98, 5, 'brandied cherry'],
    [11, 6, 'Cocktail cherries'],
    [45, 5, 'Griottine cherries'],
  ]) {
    assert.deepEqual(stockRule(entry, position, name), { role: 'garnish', equivalent: 'Brandied cherries' });
  }
  assert.ok(!EXTRA_STOCK.some(({ name }) => name === 'Brandied cherries' || name === 'Luxardo cherries'));
  assert.equal(stockRule(69, 2, 'Luxardo maraschino liqueur').equivalent, 'Maraschino liqueur');
});

test('Stand-ins retain their own name and a short consequence for detail views', () => {
  for (const [entry, position, name, substitute] of [
    [97, 0, 'Lot No. 40 Canadian rye whisky', 'Rye'],
    [81, 0, 'Perry’s Tot "navy-strength" gin', 'Gin'],
    [81, 2, 'Green Chartreuse', 'Génépy'],
    [31, 2, 'Yellow Chartreuse', 'Strega'],
    [78, 2, 'Tempus Fugit Kina L’Aéro d’Or', 'Lillet Blanc'],
    [43, 2, 'Cocchi Americano', 'Lillet Blanc'],
    [104, 1, 'Alessio vermouth bianco', 'Lillet Blanc'],
    [19, 2, 'Bianco vermouth', 'Lillet Blanc'],
    [104, 2, 'Pierre Ferrand dry curaçao', 'Cointreau'],
    [82, 1, 'Marie Brizard crème de cacao (white)', 'Dark crème de cacao'],
  ]) {
    const result = stockRule(entry, position, name);
    assert.equal(result.standIn.name, substitute);
    assert.notEqual(result.equivalent, substitute);
    assert.ok(result.standIn.note.trim());
  }
  assert.deepEqual(stockRule(55, 2, 'Lillet Blanc'), pour);
});

test('Missing classes are unique and carry no stock state', () => {
  const names = new Set(EXTRA_STOCK.map((x) => x.name));
  assert.equal(names.size, EXTRA_STOCK.length);
  for (const name of ['Génépy', 'Herbsaint', 'Irish whiskey', 'Dry curaçao']) {
    assert.ok(names.has(name));
  }
  for (const item of EXTRA_STOCK) {
    assert.ok(item.group_name);
    assert.ok(!('on_hand' in item));
  }
});

// Optional read-only coverage against a local menu snapshot. No inventory is
// needed for the unit tests, and no private fixture is copied into the repo.
test(
  'Catalog matching targets exist and only the intended lines get limited stand-ins',
  {
    skip: !process.env.DAIZU_INVENTORY,
  },
  () => {
    const { ingredients, catalog } = JSON.parse(readFileSync(process.env.DAIZU_INVENTORY, 'utf8'));
    const stock = new Set(ingredients.map((i) => i.name));
    const groups = new Set(ingredients.map((i) => i.group_name));
    for (const { name, group_name } of EXTRA_STOCK) {
      assert.ok(!stock.has(name));
      assert.ok(groups.has(group_name));
      stock.add(name);
    }
    const used = new Set();
    const campari = [];
    for (const { entry, ingredients: lines } of catalog) {
      for (const { position, name } of lines) {
        const { role, equivalent, standIn } = stockRule(entry, position, name);
        for (const target of [name, equivalent, standIn?.name].filter(Boolean)) {
          assert.ok(stock.has(target), `Unknown target at ${entry}/${position}`);
          used.add(target);
        }
        if (standIn?.name === 'Campari') campari.push([entry, position]);
        if (standIn?.name === 'Herbsaint') assert.ok(role === 'rinse' || role === 'dash');
      }
    }
    assert.deepEqual(campari, [[17, 1]]);
    for (const item of EXTRA_STOCK) assert.ok(used.has(item.name));
  },
);
