import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cabinet } from '../lib/cabinet.ts';

const stock = (name, group_name = 'Fresh', on_hand = false) => ({ name, group_name, on_hand });
const recipe = (name, ...ingredients) => ({ name, ingredients });
function plan(ingredients, ...catalog) {
  return cabinet({ ingredients, catalog, milks: [] });
}
test('Ranking counts drinks once, accepts either option and keeps the batch separate', () => {
  const a = stock('a'),
    b = stock('b'),
    c = stock('c', 'Pantry');
  const batch = { ...stock('batch', 'Prep'), parts: [['a'], ['b', 'c']] };
  const d = recipe('one', a, batch);
  const direct = recipe('two', { ...b, alternative: c });
  const p = plan([a, b, c, batch], d, direct);
  assert.deepEqual(
    p.rankings().map(({ n, uses, wins }) => [n, uses.length, wins.length]),
    [
      ['b', 2, 1],
      ['c', 2, 1],
      ['a', 1, 0],
      ['batch', 1, 0],
    ],
  );
  assert.deepEqual(p.optimize(5, true), ['a', 'b']);
  assert.deepEqual(p.outcome(['a', 'c']), { newOnes: [direct], prep: [d] });
  assert.equal(p.ready(d), false);
  const made = plan([a, b, c, { ...batch, on_hand: true }], d, direct);
  assert.deepEqual(made.missing(d), ['a']);
  assert.deepEqual(made.outcome(['a']), { newOnes: [d], prep: [] });
});
test('Stock switches, optional garnishes, holds and incomplete legacy rows', () => {
  const ice = stock('ice', 'Essentials', true),
    fruit = stock('berry');
  const basic = recipe('basic', ice, { ...fruit, optional: true });
  const hold = { ...recipe('hold', fruit), check_note: 'Recheck' };
  const empty = recipe('empty');
  const p = plan([ice, fruit], basic, hold, empty);
  assert.deepEqual(p.drinks.filter(p.ready), [basic]);
  assert.deepEqual(p.optimize(8, false), []);
  assert.deepEqual(p.outcome(['berry']), { newOnes: [], prep: [] });
  assert.deepEqual(cabinet({ recipes: [basic], ingredients: [ice, fruit], milks: [] }).drinks, [basic]);
});
test('Choose complete drinks within the cap, even with overlapping alternatives', () => {
  const items = Array.from('abcdefgh', (n) => stock(n));
  const drinks = items.map((i) => recipe(i.name, i));
  const p = plan(items, ...drinks, recipe('overlap', items[7], items[6]));
  const five = p.optimize(5, true);
  assert.equal(five.length, 5);
  assert.equal(p.outcome(five).newOnes.length, 6);
  assert.equal(p.outcome(p.optimize(8, true)).newOnes.length, 9);
});
