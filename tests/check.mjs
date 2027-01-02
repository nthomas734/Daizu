import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import {
  asksOpening,
  checkArguments,
  checkGroup,
  checkRequest,
  impactCopy,
  lastChecked,
  openingRange,
} from '../lib/bottle-check.ts';

const now = new Date('2026-04-01T03:00:00Z'); // March 31 in San Diego
const plain = { id: 1, name: 'Example', group_name: 'Spirits', on_hand: true };
const syrup = { ...plain, id: 2, name: 'Example syrup', group_name: 'Prep' };
const args = (item, answer, opening = null) => checkArguments(checkRequest(item, answer, opening), now);

test('Legacy stock, last checked and menu counts', () => {
  const a = args(plain, 'have');
  assert.deepEqual(a.p_previous, {
    name: plain.name,
    group_name: plain.group_name,
    on_hand: true,
    checked_at: null,
    opened_on: null,
    level: null,
  });
  assert.equal(a.p_level, 'full');
  assert.equal(lastChecked(), 'NEVER');
  assert.equal(lastChecked(now.toISOString()), 'MAR 31, 2026');
  assert.equal(impactCopy(3), "Three drinks on tonight's menu depend on it.");
  assert.match(impactCopy(1), /^One drink .* depends/);
  assert.match(impactCopy(0), /^No drinks/);
  assert.match(impactCopy(103), /^103 drinks/);
  assert.equal(args({ ...plain, level: 'half' }, 'have').p_level, 'half');
  assert.equal(args({ ...plain, level: 'low' }, 'have').p_level, 'full');
  assert.equal(args({ ...plain, on_hand: false }, 'low').p_level, 'low');
});

test('Opening applies to vermouth, its aromatized wine equivalents and syrups only', () => {
  for (const name of ['Sweet vermouth', 'Lillet Blanc', 'Cocchi Americano']) {
    assert.equal(asksOpening({ name }), true);
    assert.equal(checkGroup({ name }), 'WINE AND VERMOUTH');
  }
  assert.equal(asksOpening({ ...plain, group_name: 'House syrups' }), true);
  assert.equal(asksOpening({ ...plain, name: 'Grenadine' }), true);
  assert.equal(asksOpening({ ...plain, group_name: 'Wine & beer' }), false);
  assert.equal(args(plain, 'have', 'week'), null);
  assert.equal(args(syrup, 'have'), null);
  assert.equal(args(syrup, 'low'), null);
  for (const [key, date] of [
    ['week', '2026-03-28'],
    ['month', '2026-03-17'],
    ['longer', '2026-02-24'],
  ]) {
    const checked = args(syrup, 'low', key);
    assert.equal(checked.p_level, 'low');
    assert.equal(checked.p_opened_on, date);
    assert.equal(openingRange({ ...syrup, opened_on: date }, now), key);
  }
  const old = { ...syrup, opened_on: '2025-01-01', level: 'low' };
  assert.equal(args(old, 'have', 'longer').p_opened_on, old.opened_on);
  assert.equal(args(old, 'low', 'week').p_opened_on, '2026-03-28');
  assert.equal(args(old, 'gone', 'week').p_opened_on, null);
  assert.equal(args(old, 'gone').p_level, 'empty');
  assert.equal(openingRange({ ...old, on_hand: false }, now), null);
});

test('Reject invalid IDs, edits, dates, action combinations and missing concurrency tokens', () => {
  const valid = checkRequest(syrup, 'low', 'week');
  for (const patch of [
    { id: 0 },
    { id: '1' },
    { id: 1.2 },
    { id: 2 ** 53 },
    { answer: 'gone' },
    { answer: 'other' },
    { opening: 'today' },
    { opening: '__proto__' },
  ])
    assert.equal(checkArguments({ ...valid, ...patch }), null);
  for (const patch of [
    { on_hand: 1 },
    { checked_at: undefined },
    { opened_on: '2026-02-30' },
    { level: 'other' },
    { checked_at: 'yesterday' },
    { checked_at: '2026-01-01' },
  ])
    assert.equal(checkArguments({ ...valid, previous: { ...valid.previous, ...patch } }), null);
  for (const body of [null, 1, [], {}, '']) assert.equal(checkArguments(body), null);
});

// Optional, disposable PostgreSQL. NODE_PATH may point at an existing local
// @electric-sql/pglite installation. No project dependency or external database.
const require = createRequire(import.meta.url);
let PGlite;
try {
  ({ PGlite } = require('@electric-sql/pglite'));
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
}
test(
  'Migration, grants, retry, conflict, legacy toggles and atomic rollback',
  {
    skip: !PGlite && 'requires a local PGlite installation',
  },
  async (t) => {
    const db = new PGlite();
    t.after(() => db.close());
    const sql = readFileSync(new URL('../MIGRATION-BOTTLE-CHECK.sql', import.meta.url), 'utf8');
    await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create table public.daizu_library(id boolean primary key, revision integer check (revision < 4));
    insert into public.daizu_library values (true, 1);
    create table public.daizu_ingredients(id bigint primary key, name text, group_name text, on_hand boolean);
    insert into public.daizu_ingredients values (1, 'Example','Spirits', true), (2,'Example syrup','Prep', true);
    grant select on public.daizu_library to service_role;
    grant select,update on public.daizu_ingredients to service_role;
    alter table public.daizu_ingredients enable row level security;
    create policy legacy on public.daizu_ingredients to service_role using (true);
  `);
    await db.exec(sql);
    await db.exec(sql);
    const save = async (a) =>
      (
        await db.query('select public.daizu_check_bottle($1, $2, $3, $4) as result', [
          a.p_id,
          JSON.stringify(a.p_previous),
          a.p_level,
          a.p_opened_on,
        ])
      ).rows[0].result;
    const low = args(syrup, 'low', 'week');
    for (const role of ['anon', 'authenticated']) {
      await db.exec('set role ' + role);
      await assert.rejects(save(low), { code: '42501' });
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    const first = await save(low);
    assert.equal(first.revision, 2);
    assert.equal(first.ingredient.opened_on, '2026-03-28');
    assert.equal(first.ingredient.on_hand, true);
    assert.ok(first.ingredient.checked_at);
    assert.deepEqual(await save(low), first);
    const conflict = await save(args(syrup, 'gone'));
    assert.equal(conflict.conflict, true);
    assert.deepEqual(conflict.ingredient, first.ingredient);
    const gone = await save(args(first.ingredient, 'gone'));
    assert.equal(gone.revision, 3);
    assert.equal(gone.ingredient.opened_on, null);
    assert.equal(gone.ingredient.on_hand, false);
    assert.deepEqual(await save(args(first.ingredient, 'gone')), gone);
    assert.equal((await save(low)).conflict, true);
    await assert.rejects(save(args(plain, 'gone')), { code: '23514' });
    const row = async (id) => (await db.query('select * from daizu_ingredients where id=$1', [id])).rows[0];
    assert.equal((await row(1)).on_hand, true);
    assert.equal((await row(1)).checked_at, null);
    await db.exec('update daizu_ingredients set on_hand=not on_hand');
    assert.equal((await row(2)).level, null);
    assert.equal((await save(args(plain, 'have'))).conflict, true);
    assert.equal((await db.query('select revision from daizu_library')).rows[0].revision, 3);
  },
);
