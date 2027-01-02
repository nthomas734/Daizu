import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { EXTRA_STOCK } from '../lib/stock-rules.ts';

// Resolve the bundler's extensionless import for Node's native TS loader.
const file = new URL('../lib/tonight.ts', import.meta.url);
const source = stripTypeScriptTypes(readFileSync(file, 'utf8')).replace(
  /['"]\.\/stock-rules['"]/,
  JSON.stringify(new URL('stock-rules.ts', file)),
);
const { plansFor, states, planName, pick } = await import(
  'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
);

function stock(id, name, on_hand = false, props = {}) {
  return { id, name, on_hand, group_name: 'Pantry', ...props };
}
function plan(ingredients, ...lines) {
  return plansFor({
    ingredients,
    milks: [],
    catalog: [{ id: 1, entry: 17, name: 'Sample', side: 'bar', tastes: ['sour'], ingredients: lines }],
  })[0];
}

test('A single purchase can cover two needs but cannot finish a batch', () => {
  const sugar = stock(1, 'Sugar'),
    fruit = stock(2, 'Orange', true);
  const syrup = stock(3, 'House mix', false, { parts: [['Sugar'], ['Orange', 'Lime']] });
  const rows = [sugar, fruit, syrup];
  const run = () => plan(rows, syrup, sugar);
  assert.equal(run().state, states[3]);
  assert.equal(run().missing.length, 1);
  assert.equal(run().shopping.filter((i) => !i.have).length, 2);
  sugar.on_hand = true;
  assert.equal(run().state, states[2]);
  assert.equal(pick([run()], 'Bright', []).ready.length, 0);
  syrup.on_hand = true;
  sugar.on_hand = false;
  assert.equal(run().batches.length, 0);
  assert.equal(run().state, states[3]);
  sugar.on_hand = true;
  assert.equal(run().state, states[0]);
});

test('Quarantined flags, optional lines, exact pours, pinned stock and genuine stand-ins', () => {
  const aperol = stock(1, 'Aperol', true, { position: 1, needs_check: true });
  const swap = stock(2, 'Campari', true);
  const run = () => plan([aperol, swap], aperol, stock(3, 'Other', false, { optional: true }));
  assert.equal(run().state, states[1]);
  assert.equal(run().lines[0].swap.for, 'Aperol');
  assert.equal(run().shopping[0].id, 2);
  aperol.pinned = true;
  assert.equal(run().state, states[3]);
  aperol.needs_check = false;
  assert.equal(run().state, states[0]);
  assert.equal(run().shopping[0].id, 1);
});

test('Missing and cyclic links never count as ready', () => {
  const prep = stock(1, 'Infusion', false, { parts: [['No recipe']] });
  assert.equal(plan([prep], prep).ready, false);
  prep.parts = [['Infusion']];
  assert.equal(plan([prep], prep).ready, false);
});

test('Migrations and rule targets agree', () => {
  const sql = readFileSync(new URL('../MIGRATION-TONIGHT.sql', import.meta.url), 'utf8');
  for (const target of EXTRA_STOCK)
    assert.ok(
      sql.includes("('" + target.name.replaceAll("'", "''") + "','" + target.group_name + "',false)"),
      target.name,
    );
});

// The personal archive stays outside git. Compare the same scenarios as
// the shopping worksheet. A Campari Paper Plane is a separate house option.
test(
  'Full shelf, 22 bottles, and the Moneygun batch, against the private snapshot',
  { skip: !process.env.DAIZU_INVENTORY || !process.env.DAIZU_SCENARIO },
  () => {
    const menu = JSON.parse(readFileSync(process.env.DAIZU_INVENTORY, 'utf8'));
    const { planned, groceries, needsCheck } = JSON.parse(readFileSync(process.env.DAIZU_SCENARIO, 'utf8'));
    const shelf = menu.ingredients
      .filter((i) => i.on_hand && !needsCheck.includes(i.name))
      .map((i) => i.name);
    const all = menu.ingredients.concat(EXTRA_STOCK.map((x, i) => ({ ...x, id: i + 2000 })));
    const run = (bottles = [], batch = []) => {
      const own = new Set([...shelf, ...groceries, ...bottles, ...batch]);
      const ingredients = all.map((i) => ({ ...i, on_hand: own.has(i.name) }));
      return plansFor({ ...menu, ingredients });
    };
    for (const [bottles, batch, expected] of [
      [[], [], 8],
      [[], ['House sugar'], 9],
      [planned, [], 42],
      [planned, ['House sugar'], 43],
    ]) {
      const plans = run(bottles, batch);
      const ready = plans.filter((x) => x.ready && !(x.drink.entry === 17 && x.lines.some((y) => y.swap)));
      assert.equal(ready.length, expected);
      assert.equal(plans.length, 138);
      assert.ok(!plans.some((p) => [69, 72, 84, 116].includes(p.drink.entry)));
      assert.equal(new Set(plans.map(planName)).size, 138);
      assert.equal(plans.find((p) => p.drink.entry === 119).ready, false);
      assert.equal(plans.find((p) => p.drink.entry === 65).ready, false);
    }
    const french = run([], ['Demerara sugar']).find((p) => p.drink.entry === 1);
    assert.equal(french.state, states[2]);
    assert.equal(french.batches[0].name, 'House sugar');
  },
);
