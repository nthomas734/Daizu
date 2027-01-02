import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareShop, shopNeeds, quantityText, groceryKey } from '../lib/tonight-shop.ts';

const line = (name, amount, id = 1, count = 1, group_name = 'Fresh') => ({
  name,
  amount,
  id,
  count,
  group_name,
  have: false,
});
const pending = (name, qty_display, qty_note = null) => ({ name, qty_display, qty_note });
const plan = (...lines) => shopNeeds(lines).needs;

test('pool fractional pours before adding one spare, show the full need and send only the difference', () => {
  const needs = plan(
    line('Lime', '1 oz', 1, 2),
    line('lime juice', '¾ oz', 2, 2),
    line('Lime', '0.75 oz.', 1, 2),
    line('mint leaves', '8', 3, 2),
    line('club soda', '1.5 oz.', 4, 2, 'Mixers'),
  );
  assert.deepEqual(
    needs.map((n) => quantityText(n.quantity)),
    ['7', '1 bunch', '1 small'],
  );
  assert.equal(needs[0].detail, 'About 5 oz of juice, plus one spare');
  const result = compareShop(needs, [{ ...pending('limes', '4', '4'), meal: "Tuesday's dinner" }]);
  assert.equal(result[0].explanation, "4 limes for Tuesday's dinner. Daizu adds 3, not 7.");
  assert.deepEqual(
    result.map((r) => r.add),
    ['3', '1 bunch', '1 small'],
  );
});

test('Dashi display wins, count parenthesized produce once, sum manual extras and skip checked', () => {
  const needs = plan(line('lime juice', '5 oz.'));
  const rows = [
    pending('fresh lime juice', '3 tbsp (2 limes)', '9'),
    pending('Lime', null, 'Daizu · 1 lime'),
    pending('Limes', '2'),
    { ...pending('Lime', '7'), checked: true },
  ];
  assert.equal(compareShop(needs, rows)[0].add, '2');
  assert.equal(compareShop(needs, [...rows, pending('lime juice', '2 limes')])[0].add, null);
  for (const qty of [null, 'Daizu', 'a few', '1–2', '2 bags', '8 oz', '3 tbsp', '1/0']) {
    const result = compareShop(needs, [...rows, pending('lime', qty)])[0];
    assert.equal(result.add, null);
    assert.equal(result.uncertain, true);
  }
});
test('shelf goods, stand-ins and unmeasured prep parts preserve identity and never guess quantities', () => {
  const { needs, have } = shopNeeds([
    line('Dark rum', '1½ oz', 1, 2, 'Spirits'),
    line('Dark rum', '1/2 oz', 1, 1, 'Spirits'),
    line('Honey', null, 2, 1, 'Pantry'),
    line('Water', '1', 3, 1, 'Essentials'),
    line('Batch', '1', 4, 1, 'Prep'),
    { ...line('Syrup', '1', 5), have: true },
  ]);
  assert.deepEqual(have, ['Syrup']);
  assert.equal(needs.length, 2);
  assert.deepEqual(
    compareShop(needs, [pending('Rum', '1 oz'), pending('Dark rum', '1¼ oz')]).map((r) => r.add),
    ['2.25 oz', 'Check amount'],
  );
  assert.deepEqual(
    compareShop(needs, [pending('Dark rum', '1 bottle'), pending('Honey', null)]).map((r) => r.add),
    [null, null],
  );
  assert.notEqual(groceryKey('Orange bitters'), groceryKey('Orange'));
  assert.notEqual(groceryKey('Dark rum'), groceryKey('White rum'));
});

// Optional local rehearsal. SHOP_PGLITE points at a local module, never a DB URL.
test(
  'disposable Postgres: locks, stale snapshots, atomic sends, permissions and effective stock',
  { skip: !process.env.SHOP_PGLITE },
  async () => {
    const { PGlite } = await import(process.env.SHOP_PGLITE);
    const db = new PGlite();
    const file = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
    try {
      await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table daizu_ingredients(id bigint primary key,name text,group_name text,on_hand boolean,needs_check boolean default false);
      create table daizu_library(id boolean,revision integer);
      create table dashi_list_items(id uuid default gen_random_uuid(),name text,qty_note text,qty_display text,
        checked boolean,icon text,aisle text,recipe_id uuid,week_id uuid,source_recipes uuid[]);
      create table dashi_menu_weeks(id uuid,week_start date);
      create table dashi_menu_days(week_id uuid,recipe_id uuid,day_of_week integer,meal text);
      insert into daizu_ingredients values(1,'Lime','Fresh',true,true),(2,'Mint','Fresh',false,false),(3,'Sugar','Pantry',true,false);
      insert into dashi_menu_weeks select gen_random_uuid(), (now() at time zone 'America/Los_Angeles')::date - extract(dow from now() at time zone 'America/Los_Angeles')::int;
      insert into dashi_menu_days select id,gen_random_uuid(),2,'dinner' from dashi_menu_weeks;
      insert into dashi_list_items(name,qty_display,checked,week_id,source_recipes) select 'Limes','4',false,week_id,array[recipe_id] from dashi_menu_days;
      insert into dashi_list_items(name,qty_display,checked) values('Mint','1 bunch',true);
    `);
      const schema = file('SCHEMA-SYNC.sql');
      await db.exec(
        schema.slice(
          schema.indexOf('create or replace function public.daizu_grocery_key'),
          schema.lastIndexOf('-- The household route sends stock IDs only.'),
        ),
      );
      const migration = file('MIGRATION-TONIGHT-SHOP.sql');
      await db.exec(migration);
      await db.exec(migration);
      const query = async (sql, args = []) => (await db.query(sql, args)).rows[0].result;
      const read = () => query('select daizu_tonight_shop(array[1,2,3]) as result');
      const send = (expected, rows) =>
        query('select daizu_tonight_shop(array[1,2,3],$1,$2) as result', [
          JSON.stringify(expected),
          JSON.stringify(rows),
        ]);
      const before = await read();
      assert.deepEqual(
        before.stock.map((s) => s.have),
        [false, false, true],
      );
      assert.equal(before.pending.length, 1);
      assert.equal(before.pending[0].meal, "Tuesday's dinner");
      const rows = [
        { id: 1, qty: '3 limes' },
        { id: 2, qty: '1 bunch' },
      ];
      await assert.rejects(send(before, [...rows, { id: 3, qty: '1' }]));
      await assert.rejects(send(before, [rows[0], rows[0]]));
      assert.deepEqual(await read(), before);
      await db.exec('update daizu_ingredients set needs_check=false where id=1');
      await assert.rejects(send(before, rows));
      await db.exec('update daizu_ingredients set needs_check=true where id=1');
      assert.deepEqual(await send(before, rows), { added: 2 });
      await assert.rejects(send(before, rows));
      const after = await read();
      assert.deepEqual(after.stock, before.stock);
      assert.equal(after.pending.length, 3);
      assert.equal(after.pending.find((r) => r.name === 'Lime').qty_note, 'Daizu · 3 limes');
      assert.equal(compareShop(plan(line('Lime', '5 oz')), after.pending)[0].add, null);
      for (const role of ['anon', 'authenticated', 'service_role']) {
        assert.equal(
          await query(
            "select has_function_privilege($1,'daizu_tonight_shop(bigint[],jsonb,jsonb)','execute') as result",
            [role],
          ),
          role === 'service_role',
        );
      }
    } finally {
      await db.close();
    }
  },
);

test('numeric mixer and herb amounts use the original pour or leaf count', () => {
  const needs = plan(line('club soda', '1½ oz', 1, 2, 'Mixers'), line('mint leaves', '5 to 7', 2, 2));
  assert.deepEqual(
    compareShop(needs, [pending('Soda water', '2 oz'), pending('Fresh mint', '8 leaves')]).map((r) => r.add),
    ['6 leaves', '1 oz'],
  );
});

test('actual household handler previews privately, rechecks stale versions and sends trusted deltas only', async () => {
  const ts = (await import('typescript')).default;
  const src = readFileSync(new URL('../app/api/tonight/shop/route.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const writes = [];
  const snapshot = {
    stock: [{ id: 1, name: 'lime juice', have: false, group_name: 'Fresh' }],
    pending: [pending('Lime', '4'), pending('Unrelated', '8')],
  };
  const db = {
    rpc: async (name, args) => {
      assert.equal(name, 'daizu_tonight_shop');
      if (!args.expected) return { data: structuredClone(snapshot) };
      assert.deepEqual(args.expected, snapshot);
      writes.push(args.additions);
      return { data: { added: args.additions.length } };
    },
  };
  const mocks = {
    'node:crypto': await import('node:crypto'),
    '@/lib/supabase': { supabaseAdmin: () => db },
    '@/lib/tonight-shop': await import('../lib/tonight-shop.ts'),
  };
  const route = {};
  new Function('require', 'exports', js)((name) => mocks[name], route);
  const lines = [{ id: 1, count: 2, have: false, amount: '2½ oz' }];
  const post = (action, extra = {}) =>
    route.POST(
      new Request('http://localhost/api/tonight/shop', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lines, action, ...extra }),
      }),
    );
  assert.equal((await post('send')).status, 400);
  assert.equal((await post('preview', { lines: [{ ...lines[0], count: -1 }] })).status, 400);
  const result = await post('preview');
  assert.equal(result.headers.get('cache-control'), 'private, no-store');
  const preview = await result.json();
  assert.equal(preview.differences[0].add, '3');
  assert.doesNotMatch(JSON.stringify(preview), /Unrelated/);
  snapshot.pending[0].qty_display = '5';
  assert.equal((await post('send', { version: preview.version })).status, 409);
  const { version } = await (await post('preview')).json();
  assert.equal(writes.length, 0);
  assert.equal((await post('send', { version, additions: [{ id: 10, qty: '99' }] })).status, 200);
  assert.deepEqual(writes, [[{ id: 1, qty: '2 limes' }]]);
  snapshot.stock[0].have = true;
  assert.equal((await post('send', { version })).status, 409);
  assert.equal(writes.length, 1);
});
