import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as ordering from '../components/board/ordering.ts';
import * as menu from '../lib/menu.ts';

const { tonight, reviewPour, availablePairs } = ordering;
const gin = { id: 2, position: 5, name: 'Gin', on_hand: true };
const brandy = { id: 3, position: 5, name: 'Brandy', on_hand: true };
const lime = { id: 4, position: 0, name: 'Lime', on_hand: true };
const recipe = {
  kind: 'recipe', id: 7, side: 'bar', name: 'Sample', board_name: 'SAMPLE', glass: 'coupe',
  blurb: 'Tart', selection: 'original', ingredients: [lime, gin], versionNote: 'Maker only',
  method: ['Private'], source_page: 'Internal',
};
const other = { ...recipe, selection: 'replacement', ingredients: [brandy, lime] };
const wine = { kind: 'wine', id: 7, name: 'Test bottle', board_name: 'WHITE', qty: 3 };
const visitor = { customer: 'Sam', category: 'bar', quantity: 2, strength: 'strong', notes: 'No ice' };
const body = { ...visitor, drink: recipe.name, special: { kind: 'recipe', id: 7, selection: 'original' } };

test('The household can see two published specials outside rotation. Guests must be hosted.', () => {
  const state = { hosting: false, specials: [recipe, { ...recipe, id: 8 }, { ...recipe, id: 9 }] };
  assert.deepEqual(tonight(state, false).map((d) => d.id), [7, 8]);
  assert.deepEqual(tonight(state, true), []);
  assert.deepEqual(tonight({}, false), []);
  assert.deepEqual(availablePairs({}, menu.HIGHBALL_SPIRITS), menu.HIGHBALL_SPIRITS);
  assert.deepEqual(availablePairs({ pairs: [] }, menu.HIGHBALL_SPIRITS), []);
});

test('Keep the offered alternative by position until lost, including repeated IDs and reordered lines', () => {
  const held = { ...recipe, ingredients: [...recipe.ingredients, { ...gin, position: 11 }] };
  const updated = { ...other, ingredients: [{ ...gin, position: 11 }, ...other.ingredients] };
  assert.equal(reviewPour(held, updated, [gin, brandy, lime], false, false), null);
  const prompt = reviewPour(recipe, other, [{ ...gin, on_hand: false }, brandy, lime], false, false);
  assert.equal(prompt.action, 'Switch to Brandy');
  assert.equal(prompt.replacement.selection, 'replacement');
  assert.equal(reviewPour(other, recipe, [gin, brandy], false, false), null);
  assert.equal(reviewPour(other, recipe, [gin, { ...brandy, on_hand: false }], false, false).action, 'Switch to Gin');
  assert.equal(reviewPour(recipe, undefined, [], true, false).replacement, undefined);
  assert.equal(reviewPour(recipe, recipe, [], true, false).replacement, undefined);
  assert.equal(reviewPour(recipe, other, [], false, true), null);
  const guest = reviewPour(recipe, other, [], true, true);
  assert.doesNotMatch(guest.action + guest.message, /Gin|Brandy/);
  assert.equal(guest.replacement.selection, 'replacement');
});

test('Older unslotted records remain usable and a lost line without a replacement blocks ordering', () => {
  const old = { ...recipe, selection: undefined, ingredients: [{ ...gin, position: undefined }] };
  assert.equal(reviewPour(old, old, [], false, false), null);
  assert.match(reviewPour(old, { ...old, ingredients: [] }, [], true, false).message, /No available alternative/);
});

// Exercise the actual handlers without importing Supabase, web push or any live credentials.
function routes() {
  const state = {
    menu: { hosting: true, pairs: ['gin'], recipes: [recipe], off: [], milks: [], pours: [wine],
      specials: [other], ingredients: [gin, brandy], catalog: [recipe] },
    writes: [], owner: true, resolved: [], conflict: false,
  };
  const db = {
    rpc: async (name, { ticket }) => {
      assert.equal(name, 'daizu_guest_order');
      if (state.conflict) return { error: { code: 'P0001' } };
      state.writes.push(ticket);
      return { data: 23 };
    },
    from: (table) => ({
      select() { return this; }, eq() { return this; },
      insert(order) { state.writes.push(order); return this; },
      async single() { return { data: { id: 23, ...state.writes[0] } }; },
      async maybeSingle() {
        return { data: table === 'daizu_guest_tickets' ? state.owner && { order_id: 23 }
          : { id: 23, drink: recipe.name, category: 'bar', special: recipe } };
      },
    }),
  };
  const mocks = {
    'next/server': { NextResponse: Response },
    '@/lib/menu': menu, '@/components/board/ordering': ordering,
    '@/lib/service-server': {
      readService: async () => state.menu,
      resolveSpecial: async (req, guest = false) => {
        state.resolved.push([req.special, guest]);
        if (req.special.kind === 'wine') return wine;
        return req.special.selection === recipe.selection ? recipe : null;
      },
    },
    '@/lib/supabase': { supabaseAdmin: () => db },
    '@/lib/push-server': { sendToRole: async () => 1 },
    '@/lib/pushover': {}, '@/lib/ahead-server': {}, '@/dev/fixtures': {},
  };
  for (const name of ['guest', 'orders']) {
    const file = new URL('../app/api/' + name + '/route.ts', import.meta.url);
    const js = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const route = {};
    new Function('exports', 'require', js)(route, (key) => {
      assert.ok(Object.hasOwn(mocks, key), key);
      return mocks[key];
    });
    state[name] = route;
  }
  return state;
}
function req(payload, query = '') {
  return {
    json: async () => structuredClone(payload),
    headers: new Headers({ 'Content-Type': 'application/json' }),
    cookies: { get: () => ({ value: '01234567-0123-0123-0123-0123456789ab' }) },
    nextUrl: { searchParams: new URLSearchParams(query) },
  };
}

test('Guest menu and owned receipt expose neither stock nor saved instructions or selection on receipt', async () => {
  const state = routes();
  const result = await (await state.guest.GET(req())).json();
  assert.deepEqual(result.specials[0].ingredients, []);
  assert.equal(result.pours[0].qty, 1);
  assert.doesNotMatch(JSON.stringify(result), /Brandy|Maker only|Internal|Private|catalog/);
  const receipt = await (await state.guest.GET(req(null, 'id=23'))).json();
  assert.deepEqual(receipt.order.special, { kind: 'recipe', side: 'bar' });
  state.owner = false;
  assert.equal((await state.guest.GET(req(null, 'id=23'))).status, 404);
  state.menu.hosting = false;
  assert.deepEqual((await (await state.guest.GET(req())).json()).specials, []);
  assert.equal((await state.guest.POST(req(body))).status, 403);
});

for (const name of ['guest', 'orders']) {
  test(name + ' saves only the resolved version, preserving notes and quantity with a fixed book pour', async () => {
    const state = routes();
    const response = await state[name].POST(req(body));
    assert.equal(response.status, 200);
    assert.deepEqual(state.resolved, [[body.special, name === 'guest']]);
    assert.deepEqual(state.writes[0].special, recipe);
    assert.equal(state.writes[0].notes, 'No ice');
    assert.equal(state.writes[0].quantity, 2);
    assert.equal(state.writes[0].strength, 'standard');
    if (name === 'guest') assert.deepEqual(await response.json(), { id: 23 });
    const bad = { ...body, special: { ...body.special, selection: 'invalid' } };
    assert.equal((await state[name].POST(req(bad))).status, 409);
    assert.equal(state.writes.length, 1);
  });
  test(name + ' validates available pairs, regular controls and wine by kind, even with overlapping IDs', async () => {
    const state = routes();
    const highball = { ...visitor, drink: 'HOUSE HIGHBALL', spirit: 'rum' };
    assert.equal((await state[name].POST(req(highball))).status, 409);
    assert.equal((await state[name].POST(req({ ...highball, spirit: 'gin' }))).status, 200);
    assert.equal(state.writes[0].strength, 'strong');
    assert.equal(state.writes[0].spirit, 'gin');
    state.menu.off = ['NEGRONI'];
    assert.equal((await state[name].POST(req({ ...visitor, drink: 'NEGRONI' }))).status, 409);
    assert.equal((await state[name].POST(req({ ...visitor, drink: wine.name, special: { id: 7, kind: 'wine' } }))).status, 200);
    assert.equal(state.writes[1].quantity, 1);
    assert.equal(state.writes[1].special.kind, 'wine');
  });
}

test('An unlisted recipe, missing guest token or late stock conflict never writes a guest order', async () => {
  const state = routes();
  const post = async (special) => (await state.guest.POST(req({ ...body, special }))).status;
  assert.equal(await post({ ...body.special, id: 8 }), 409);
  assert.equal(await post({ kind: 'recipe', id: 7 }), 409);
  assert.equal(state.resolved.length, 0);
  state.conflict = true;
  assert.equal(await post(body.special), 409);
  assert.equal(state.writes.length, 0);
});

test('Whiskey service exposes only the bottles on hand, with a rye default for older phones', () => {
  const whiskey = ordering.whiskeyOptions([
    { name:'Bourbon', bottle:'Example', on_hand:true, prep:['private'] },
    { name:'Rye', bottle:'House Bottled-in-Bond', on_hand:true },
    { name:'Gin', on_hand:true },
  ]);
  assert.deepEqual(whiskey, [
    {name:'House Bottled-in-Bond rye', label:'House', kind:'rye'},
    {name:'Example bourbon', label:'Example', kind:'bourbon'},
  ]);
  assert.equal(ordering.acceptsWhiskey({whiskey},'GOLD COAST',null),true);
  assert.equal(ordering.acceptsWhiskey({whiskey:whiskey.slice(1)},'GOLD COAST',null),false);
  assert.deepEqual(ordering.whiskeyOptions([{name:'Bourbon',on_hand:false}]),[]);
});

for (const actor of ['guest','orders']) {
  test(actor+' validates the selected bottle again and never substitutes a missing bourbon', async () => {
    const state=routes();
    const order={...visitor,drink:'OLD FASHIONED',strength:'standard',spirit:'Example bourbon'};
    state.menu.whiskey=ordering.whiskeyOptions([{name:'Bourbon',bottle:'Example',on_hand:true}]);
    assert.equal((await state[actor].POST(req(order))).status,200);
    assert.equal(state.writes[0].spirit,order.spirit);
    state.menu.whiskey=ordering.whiskeyOptions([{name:'Rye',on_hand:true}]);
    assert.equal((await state[actor].POST(req(order))).status,409);
    assert.equal(state.writes.length,1);
  });
}

test('Guest projections drop private order copy. Only an explicit Dez can save a recipe by ID.',async()=>{
  const state=routes();
  state.menu.houses={'OLD FASHIONED':{name:'House',note:'Bright',lines:['private amounts']}};
  state.menu.specials=[{...recipe,order_card:{story:'private story',labels:{}}}];
  assert.doesNotMatch(JSON.stringify(await (await state.guest.GET(req())).json()),/order_card|private story|private amounts/);
  await state.orders.POST(req({...body,saveAsFav:true}));
  assert.equal(state.writes.length,1);
  await state.orders.POST(req({...body,saveAsFav:true,customer:' Dez '}));
  assert.equal(state.writes.at(-1).subcategory,'recipe:7');
});
