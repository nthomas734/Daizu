// Daizu-credits device. Data and edits stay in this instance of the authenticated barista view.
import * as boardKit from '../board/project';
import art from '../art.json';
import styles from './styles';
import { hydrate, serialize, session, cabinet, receiveItems } from './session';
function drinkIcon(entry) {
  if (Object.hasOwn(art, entry.glass) && art[entry.glass]) return art[entry.glass];
  if (entry.name === 'Absinthe Drip') return art.drip || '';
  if (entry.name === 'Hemingway Daiquiri' && entry.variantLabel === 'Shaken') return art.shaken || '';
  return '';
}
const logo = (size, stroke = 6) =>
  `<svg viewBox="0 0 200 200" width="${size}" height="${size}" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"><path d="M 65 60 Q 60 35 75 40 Q 80 50 82 62"/><path d="M 135 60 Q 140 35 125 40 Q 120 50 118 62"/><ellipse cx="100" cy="115" rx="55" ry="65"/><path d="M 100 60 Q 85 100 90 145 Q 95 165 100 175"/></svg>`;
const tabArt = {
  queue:
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5H21.5M4.5 5V16.5L6.5 15L8.5 16.5L10.5 15L12.5 16.5V5M15 5V20L17 18.5L19 20V5M7 8.5H10M7 11.5H9"/></svg>',
  order:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="display:block"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"></path><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"></path><path d="M10 3.5v4M8 5.5h4"></path></g></svg>',
  beans:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="display:block"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="6.5" ry="8.5" transform="rotate(-30 12 12)"></ellipse><path d="M15.5 5.5c-3 2-1.5 5-3.5 6.5s-4.5 2-4.5 6"></path></g></svg>',
  more: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="display:block"><g fill="currentColor"><circle cx="5.5" cy="12" r="1.6"></circle><circle cx="12" cy="12" r="1.6"></circle><circle cx="18.5" cy="12" r="1.6"></circle></g></svg>',
};
export function mount(root, snapshot, { show, exitTab, reload, badge, initial }) {
  // The original renderer interpolates catalog text into element bodies.
  // Escape markup before rendering it. Attribute and free-text fields go through e().
  const data = JSON.parse(JSON.stringify(snapshot.data).replaceAll('<', '&lt;'));
  const controller = new AbortController();
  const listen = (type, fn) => root.addEventListener(type, fn, { signal: controller.signal });
  let opened = false,
    busy = false,
    disposed = false,
    entry = 'cab:0';
  root.innerHTML =
    '<style></style><section class="device" aria-label="Recipe library"><header></header><div class="body" tabindex="-1"></div><div class="toast" role="status"></div><nav aria-label="Barista"></nav></section>';
  root.querySelector('style').textContent = styles;
  const $ = (q) => root.querySelector(q),
    el = $('.body'),
    dev = $('.device'),
    toast = $('.toast');
  const e = (t) =>
    String(t ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const uniq = (a) => [...new Set(a)],
    nword = (n, word, pl = word + 's') => n + ' ' + (n === 1 ? word : pl),
    pretty = (s) => s[0].toUpperCase() + s.slice(1);
  const norm = (s) =>
    String(s ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}|[’'.-]/gu, '')
      .replace(/&/g, 'and');
  const matches = (q, ...parts) =>
    norm(q)
      .trim()
      .split(/\s+/)
      .every((a) => norm(parts.flat().join(' ')).includes(a));
  const act = (key, txt, c = 'link', other = '') =>
    ' <button class="' + c + '" data-do="' + e(key) + '" ' + other + '>' + txt + '</button>';
  const onAttr = (on) => 'aria-pressed="' + !!on + '"';
  const tabs = (labels, idx, k) =>
    '<div class=tabs>' + labels.map((x, i) => act(k + ':' + i, x, '', onAttr(i === idx))).join('') + '</div>';
  const check = (key, title, on, sub = '', post = '') =>
    act(
      key,
      `<span class=check aria-hidden=true>${on ? '✓' : ''}</span><span><b>${title}</b>${small(sub)}</span>${post}`,
      'row',
      onAttr(on),
    );
  const small = (t) => (t ? '<small>' + t + '</small>' : ''),
    em = (t) => (t ? '<em>' + t + '</em>' : ''),
    p = (t) => '<p>' + t + '</p>',
    h = (t) => '<h3>' + t + '</h3>',
    title = (t) => '<h2>' + t + '</h2>';
  const arrow = '<span class=arrow aria-hidden=true>›</span>';
  const row = (key, t, s = '', post = arrow) =>
    act(key, '<span><b>' + t + '</b>' + small(s) + '</span>' + post, 'row');
  const topLine = (a, b) => '<div class=top>' + a + b + '</div>',
    note = (t) => '<div class=notice>' + t + '</div>';
  const fold = (a, b, opened = false) =>
    '<details' + (opened ? ' open' : '') + '><summary>' + a + '</summary>' + b + '</details>';
  const list = (items, tag = 'ol') =>
    '<' + tag + '>' + items.map((x) => '<li>' + x + '</li>').join('') + '</' + tag + '>';
  const opts = (key, label, values, current) =>
    `<select data-field="${key}" aria-label="${label}">${Object.entries(values)
      .map(
        ([k, n]) =>
          '<option value="' + e(k) + '" ' + (k == current ? 'selected' : '') + '>' + e(n) + '</option>',
      )
      .join('')} </select>`;
  const mapping = (arr) => Object.fromEntries(arr.map((x) => [x, x]));
  const waits = {
    Horchata: '12 hours',
    'Cinnamon-infused tequila': '24 hours',
    'Watermelon shrub': 'At least 48 hours',
    'Hibiscus-infused orange bitters': '24–48 hours',
    'Black pepper tincture': '48 hours',
    'Blueberry, sage & honey shrub': 'Overnight',
    'Starburst-infused vodka': 'At least 48 hours',
  };
  const houseKeys = [
    ['Rye', 'Simple syrup', 'Angostura bitters', 'Orange bitters', 'Orange'],
    ['Gin', 'Tonic water', 'Lime'],
    ['White rum', 'Lime', 'Demerara syrup'],
    ['Vodka', 'Espresso', 'Coffee liqueur', 'Simple syrup', 'Espresso beans'],
    ['Rye', 'Honey syrup', 'Lemon', 'Hazy IPA'],
    [
      'Gin',
      'Raspberries',
      'Blackberries',
      'Strawberries',
      'Lime',
      'Hibiscus ginger beer',
      'Tonic water',
      'Mint',
    ],
    ['Gin', 'Campari', 'Sweet vermouth', 'Orange'],
    ['Soda water'],
  ];
  const pairs = [
    ['Rye', 'Lemon'],
    ['Gin', 'Lime'],
    ['Vodka', 'Lime'],
    ['White rum', 'Lime'],
  ];
  const books = data.drinks.map((d, id) => ({ ...d, id, source_book: 'Chicago Cocktails' }));
  const houses = data.house.map((d, i) => ({
    ...d,
    id: i + 200,
    house: true,
    label: d.name.toLowerCase().replace(/(^|\s)\w/g, (a) => a.toUpperCase()),
    keys: houseKeys[i],
  }));
  const allStock = data.stock.map((x, id) => ({ ...x, id }));
  const info = Object.fromEntries(allStock.map((i) => [i.name, i])),
    idx = (n) => info[n].id,
    item = (i) => allStock[+i].name;
  const isFresh = (n) => info[n].group_name === 'Fresh',
    isBatch = (n) => !!info[n].parts,
    buyable = (n) => !isBatch(n) && info[n].group_name !== 'Essentials';
  const drink = (id) =>
      id >= 200 ? houses[id - 200] : id >= 47 ? data.mee.find((x) => x.id == id) : books[+id],
    dname = (d) => d.label || d.name + (d.variantLabel ? ' · ' + d.variantLabel : '');
  const byName = (a, b) => dname(a).localeCompare(dname(b));
  const freshState = () => ({
    stock: new Set(data.stock.filter((i) => i.on_hand).map((i) => i.name)),
    listed: new Set(),
    received: [],
    scope: {},
    drafts: [],
    votes: {
      0: true,
      1: true,
      2: true,
      3: true,
      4: true,
      5: true,
      6: true,
      7: true,
      8: true,
      9: true,
      10: true,
    },
    choices: {},
    confirm: {},
    rule: { reach: false, single: 3, batch: 2, wait: true },
    aside: new Set([84, 69, 116]),
    keep: new Set(),
    night: [],
    live: [],
    disabled: new Set(),
    wines: new Set(data.wines.map((_, i) => i)),
    versions: {},
    tickets: [],
    plan: { scope: 0, cap: 5, empty: false, fresh: false, skip: [], off: [] },
    categories: {},
    q: {},
    base: '',
    status: '',
    source: '',
    rank: 0,
  });
  let S = hydrate(freshState(), snapshot),
    v = { page: 'more' },
    stack = [],
    undo = null,
    toastID,
    library,
    stock,
    uses,
    activeUses,
    cache;
  function lines(d, ver = S.versions[d.id]) {
    const mine = ver?.enabled;
    return d.ingredients
      .filter((i) => !i.equipment && !(mine && ver.omit && d.id === 16 && i.item === 'Edible gold leaf'))
      .map((x) => {
        const pick =
          S.confirm[d.id + '-' + x.position] && x.candidate
            ? [x.candidate]
            : mine && [x.item, x.alternative].includes(ver.pick) && x.alternative
              ? [ver.pick]
              : x.options || [x.item, x.alternative].filter(Boolean);
        return { ...x, pick };
      });
  }
  const omitted = (d) => d.id === 16 && S.versions[d.id]?.enabled && S.versions[d.id].omit;
  const steps = (d) =>
    omitted(d) ? d.method.map((x) => x.replace(' Garnish with edible gold leaf.', '')) : d.method;
  const desc = (d) => (omitted(d) ? d.blurb.replace(', finished with gold leaf', '') : d.blurb || d.note);
  const garnish = (d) => (omitted(d) ? 'None' : d.garnish);
  const folded = (n) => [n, ...(info[n]?.parts || []).flat().flatMap(folded)];
  function expandNeeds(gs, on) {
    const groups = [],
      batches = [];
    function run(g) {
      if (g.some((n) => on.has(n))) return;
      if (isBatch(g[0])) {
        if (!batches.includes(g[0])) {
          info[g[0]].parts.forEach(run);
          batches.push(g[0]);
        }
      } else groups.push(g);
    }
    gs.forEach(run);
    return { groups, batches };
  }
  function rebuild() {
    library = [...books, ...data.mee];
    stock = allStock;
    uses = {};
    activeUses = {};
    cache = new Map();
    for (const d of [...library, ...houses]) {
      let stems = d.house
        ? [...d.keys, ...(d.id === 207 ? pairs.flat() : [])]
        : lines(d).flatMap((i) => i.pick);
      for (const n of uniq(stems.flatMap(folded))) {
        (uses[n] ??= []).push(d);
        if (!S.aside.has(d.id)) (activeUses[n] ??= []).push(d);
      }
    }
  }
  const reuse = (n) => uses[n]?.length || 0,
    freq = (n) => activeUses[n]?.length || 0;
  const family = (d) => ([50, 204].includes(d.id) ? 'gold-' + d.id : norm(d.name));
  function sharedUse(n, d) {
    return (uses[n] || []).some((alt) => {
      if (family(d) === family(alt)) return false;
      if (!S.rule.reach) return true;
      if (!active(alt) || !inService(alt)) return false;
      const on = addSet(S.stock, [n]);
      if (alt.id === 207)
        return (
          on.has('Soda water') &&
          pairs.some((pair) => (n === 'Soda water' || pair.includes(n)) && pair.every((x) => on.has(x)))
        );
      if (alt.house) return alt.keys.every((x) => on.has(x));
      return (
        lines(alt).every((x) => x.pick.some((y) => on.has(y))) && lines(alt).some((x) => x.pick.includes(n))
      );
    });
  }
  function need(d, on = S.stock, prefer = [], exclude = []) {
    if (on === S.stock && !prefer.length && !exclude.length && cache.has(d.id)) return cache.get(d.id);
    let groups = d.house ? d.keys.map((x) => [x]) : lines(d).map((x) => x.pick);
    if (d.id === 207) {
      const cost = (pair) =>
        pair.reduce(
          (t, n) => t + (on.has(n) ? 0 : exclude.includes(n) ? 100 : prefer.includes(n) ? 0.1 : 1),
          0,
        );
      groups = groups.concat(
        pairs
          .slice()
          .sort((a, b) => cost(a) - cost(b))[0]
          .map((n) => [n]),
      );
    }
    const lacks = groups.filter((g) => !g.some((n) => on.has(n)));
    const { groups: choices, batches } = expandNeeds(lacks, on);
    const cost = (n) =>
      (exclude.includes(n) ? 5000 : 0) - (prefer.includes(n) ? 1000 : 0) - freq(n) * 3 - reuse(n);
    const buy = uniq(
      choices.filter((g) => g.every(buyable)).map((g) => [...g].sort((a, b) => cost(a) - cost(b))[0]),
    );
    const alone = buy.filter((n) => !sharedUse(n, d)),
      shared = buy.filter((n) => !alone.includes(n)),
      delays = uniq(batches.map((n) => waits[n]).filter(Boolean));
    const unknown = batches.filter((n) => info[n].unknown);
    const result = {
      unknown,
      lacks,
      batches,
      choices,
      buy,
      alone,
      shared,
      delays,
      ready: !lacks.length && !d.check_note,
      block: !!unknown.length || choices.flat().some((n) => !buyable(n)) || !!d.check_note,
    };
    if (on === S.stock && !prefer.length && !exclude.length) cache.set(d.id, result);
    return result;
  }
  const ready = (d) => need(d).ready,
    active = (d) => !S.aside.has(d.id),
    pool = () => library.filter(active);
  const shortage = (r) =>
    [
      r.unknown?.length ? 'Prep incomplete' : '',
      r.buy.length ? nword(r.buy.length, 'purchase') : '',
      r.batches.length ? nword(r.batches.length, 'batch', 'batches') : '',
      ...r.delays,
    ]
      .filter(Boolean)
      .join(' · ') || (r.ready ? 'Ready' : 'Check essentials');
  function flags(r) {
    return [
      r.alone.length >= S.rule.single ? nword(r.alone.length, 'one-off purchase') : '',
      r.batches.length >= S.rule.batch ? nword(r.batches.length, 'batch', 'batches') : '',
      ...(S.rule.wait ? r.delays : []),
    ].filter(Boolean);
  }
  const review = () =>
    pool()
      .filter((d) => !S.keep.has(d.id) && flags(need(d)).length)
      .sort((a, b) => need(a).buy.length - need(b).buy.length || byName(a, b));
  function searchDrink(q, d) {
    let ns = d.house
      ? d.keys
      : d.ingredients
          .filter((x) => !x.equipment)
          .flatMap((i) => i.options || [i.item, i.alternative].filter(Boolean))
          .flatMap(folded);
    return matches(
      q,
      d.name,
      d.label,
      d.credit,
      d.venue,
      d.variantLabel,
      d.source_book,
      d.source_bar,
      d.source_page,
      d.source_address,
      d.garnish,
      d.glass,
      d.tastes,
      d.base,
      ns,
      ns.map((n) => info[n]?.bottle),
      d.ingredients.map((i) => i.detail || i),
      d.blurb,
    );
  }
  function batchInfo(n, on = S.stock) {
    if (info[n].unknown && !on.has(n)) return 'Needs source · p. ' + info[n].unknown;
    const { groups: missing, batches } = expandNeeds(info[n].parts, on);
    return [
      on.has(n)
        ? 'Batch ready'
        : missing.length
          ? nword(missing.length, 'item') + ' to buy'
          : 'Ready to make',
      !on.has(n) && batches.length ? nword(batches.length, 'prior batch', 'prior batches') : '',
      !on.has(n) && (info[n].lead || waits[n]),
    ]
      .filter(Boolean)
      .join(' · ');
  }
  const source = (d) =>
    d.house
      ? 'House menu'
      : [d.id >= 47 ? 'Meehan’s' : d.source_bar || d.source_book, d.source_page].filter(Boolean).join(' · ');
  const drinkRow = (d, sub = source(d), status = '', key = 'drink:' + d.id) =>
    act(
      key,
      '<span class=g>' +
        drinkIcon(d) +
        '</span><span><b>' +
        dname(d) +
        '</b>' +
        small(sub) +
        em(status) +
        '</span>' +
        arrow,
      'row',
    );
  const search = (key, placeholder) =>
    `<div class=search><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15L21 21"/></svg><input id="find" type="search" autocomplete="off" data-query="${key}" placeholder="${placeholder}" aria-label="${placeholder}" value="${e(S.q[key])}"></div>`;
  const nothing = (t) => '<p class=empty>' + t + '</p>';
  const stockRow = (n) =>
    check('stock:' + idx(n), n, S.stock.has(n), info[n].bottle || (S.listed.has(n) ? 'On Dashi list' : ''));
  const batchRow = (n, on = S.stock) => row('batch:' + idx(n), n, batchInfo(n, on));

  function rotation() {
    const i = v.tab || 0,
      r = review(),
      rule = S.rule;
    const values = [
      r,
      pool().sort((a, b) => need(a).buy.length - need(b).buy.length),
      library.filter((d) => !active(d)),
    ][i];
    const summary = [
      rule.single < 50 ? rule.single + '+ one-off purchases' : '',
      rule.batch < 50 ? rule.batch + '+ ' + (rule.batch == 1 ? 'batch' : 'batches') : '',
      rule.wait ? 'overnight prep' : '',
    ].filter(Boolean);
    const head =
      topLine(title('rotation'), act('rules', 'Edit rules')) +
      p(summary.length ? 'Review drinks with ' + summary.join(' or ') + '.' : 'All review rules are off.') +
      tabs(['Review ' + r.length, 'In rotation ' + pool().length, 'Aside ' + S.aside.size], i, 'rot');
    let intro =
      i === 0
        ? topLine(
            small(S.rule.reach ? 'Only immediate reuse counts.' : 'Nothing moves until you decide.'),
            r.length ? act('bulk', 'Review all ' + r.length) : '',
          )
        : i === 1
          ? p('These drinks count toward routine shopping plans. Only ready ones reach the private board.')
          : p('Out of everyday plans. You can still feature one or two on the main menu for a night.');
    let q = S.q['r' + i] || '';
    const visible = values.filter((d) => searchDrink(q, d));
    return (
      head +
      intro +
      (values.length > 6 ? search('r' + i, 'Find a drink or ingredient') : '') +
      (visible
        .map((d) => {
          const t = need(d);
          if (i)
            return drinkRow(
              d,
              shortage(t) + (S.keep.has(d.id) ? ' · Kept by you' : ''),
              t.alone.length ? nword(t.alone.length, 'one-off purchase') : '',
            );
          const details = [
            t.alone.length ? nword(t.alone.length, 'one-off purchase') : '',
            t.batches.length ? nword(t.batches.length, 'batch', 'batches') : '',
            ...t.delays,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            '<div class=decision>' +
            drinkRow(d, details, '') +
            '<div class=under>' +
            small(
              (t.alone.length ? t.alone.join(', ') : t.batches.join(', ')) +
                (t.shared.length ? ' · ' + t.shared.length + ' shared' : ''),
            ) +
            act('away:' + d.id, 'Set aside', 'minor') +
            act('keep:' + d.id, 'Keep', 'link') +
            '</div></div>'
          );
        })
        .join('') ||
        nothing(
          q
            ? 'No matches in this list.'
            : [
                'All caught up. New recipes and changes to stock can bring drinks here.',
                'You’ve set every drink aside. Open Aside to bring one back.',
                'No drinks set aside.',
              ][i],
        )) +
      (S.keep.size || S.aside.size || Object.keys(S.votes).length
        ? row('decisions', 'Review my choices', 'Restore recipes or copy your decisions')
        : '') +
      row(
        'night',
        'Tonight’s specials',
        S.night.length
          ? S.night.map((x) => drink(x).name).join(' · ')
          : 'Feature up to two drinks on the main menu',
      )
    );
  }
  function rules() {
    const r = S.rule,
      count = review().length;
    return (
      title('review rules') +
      p('A drink comes up for review if it meets any rule. Your Keep and Set aside decisions always win.') +
      topLine(
        '<b>One-off purchases</b>',
        opts(
          'single',
          'One-off purchases',
          { 1: '1 or more', 2: '2 or more', 3: '3 or more', 4: '4 or more', 5: '5 or more', 99: 'Ignore' },
          r.single,
        ),
      ) +
      small('Count missing purchases, including batch ingredients. Versions of the same drink count once.') +
      check(
        'reach',
        'Only count practical reuse',
        r.reach,
        'Count an item as shared only if it could be used immediately in another active drink, with no further shopping or prep. Otherwise count every potential use.',
      ) +
      '<div class=section>' +
      topLine(
        '<b>Unmade batches</b>',
        opts(
          'batch',
          'Unmade batches',
          { 1: '1 or more', 2: '2 or more', 3: '3 or more', 99: 'Ignore' },
          r.batch,
        ),
      ) +
      small('Count each preparation once. Checking a finished batch removes that work from the review.') +
      '</div>' +
      check('wait', 'Overnight or longer', r.wait, 'Only where the recipe gives a waiting time.') +
      h(nword(count, 'drink') + ' for review') +
      small(
        'As the collection grows, ingredients may find new uses. Review rules never move a drink by themselves.',
      ) +
      act('back', 'View rotation', 'primary') +
      act('unkeep', 'Clear Keep decisions (' + S.keep.size + ')', 'link', S.keep.size ? '' : 'disabled')
    );
  }
  function bulk() {
    const r = review();
    return (
      title('set aside ' + r.length + '?') +
      p(
        'These leave routine plans and the private board. Your recipes, checked stock and tonight’s picks stay intact.',
      ) +
      act('confirmBulk', 'Set aside ' + r.length + ' drinks', 'primary') +
      act('back', 'Go back') +
      r.map((d) => drinkRow(d, flags(need(d)).join(' · '))).join('')
    );
  }
  function cabinetView() {
    const i = v.tab || 0,
      key = ['drinks', 'stock', 'shop'][i],
      q = S.q[key] || '';
    let head =
      title('secret menu') +
      tabs(['Drinks', 'On hand', 'Shop'], i, 'cab') +
      topLine(
        small(library.filter(ready).length + ' of ' + library.length + ' ready'),
        act('plan', 'Plan for guests →'),
      ) +
      search(
        key,
        ['Drink, bar, book or ingredient', 'Ingredient, bottle or drink', 'Purchase, prep or drink'][i],
      );
    if (!i) {
      const arr = library.filter((d) => {
        const r = need(d);
        return (
          searchDrink(q, d) &&
          (!S.base || d.base === S.base || d.ingredients.some((x) => x.alternative_base === S.base)) &&
          (!S.source || S.source === d.source_book) &&
          (!S.status ||
            {
              ready: r.ready,
              one: r.buy.length === 1 && !r.batches.length,
              prep: !!r.batches.length,
              active: active(d),
              aside: !active(d),
              edited: !!S.versions[d.id],
            }[S.status])
        );
      });
      const filtered = [S.base, S.source, S.status].filter(Boolean).length;
      head += topLine(
        act('filters', 'Filters' + (filtered ? ' (' + filtered + ')' : ''), 'minor'),
        act('rotation', 'Review rotation · ' + review().length),
      );
      let groups = [
        ['ready now', (d) => ready(d)],
        ['one purchase away', (d) => need(d).buy.length === 1 && !need(d).batches.length],
        ['make a batch', (d) => !need(d).buy.length && need(d).batches.length],
        ['missing more', (d) => true],
      ];
      let left = arr.slice();
      return (
        head +
        (!arr.length
          ? nothing('No drinks match. Try another search or clear your filters.') +
            act('clear', 'Clear search and filters')
          : '') +
        groups
          .map(([label, test], j) => {
            let rows = left.filter(test);
            left = left.filter((d) => !test(d));
            if (j === 3)
              rows.sort(
                (a, b) =>
                  need(a).buy.length - need(b).buy.length || need(a).batches.length - need(b).batches.length,
              );
            return rows.length
              ? h(label) +
                  rows
                    .map((d) => {
                      const t = need(d);
                      return drinkRow(
                        d,
                        source(d) + (active(d) ? '' : ' · Set aside'),
                        j === 0 ? '' : j === 1 ? t.buy[0] : j === 2 ? t.batches.join(', ') : shortage(t),
                      );
                    })
                    .join('')
              : '';
          })
          .join('')
      );
    }
    const category = S.categories[key] || '',
      match = (i) =>
        matches(
          q,
          i.name,
          i.bottle,
          i.parts?.flat(),
          (uses[i.name] || []).map((d) => [dname(d), d.credit, d.source_book, d.source_bar]),
        );
    if (i === 1) {
      head += topLine(
        opts(
          'stock',
          'Stock group',
          { '': 'All groups', Fresh: 'Fresh', cab: 'Cabinet', Prep: 'Prep' },
          category,
        ),
        act('fresh', 'Review fresh'),
      );
      const arr = stock.filter(
        (x) =>
          match(x) &&
          (!category ||
            category === x.group_name ||
            (category === 'cab' && !['Fresh', 'Prep'].includes(x.group_name))),
      );
      const groups = uniq(['Fresh', ...stock.map((i) => i.group_name)]);
      return (
        head +
        small(nword(S.stock.size, 'item') + ' marked on hand') +
        (groups
          .map((g) => {
            let a = arr.filter((x) => x.group_name === g);
            if (g === 'Fresh') a.sort((a, b) => Number(b.on_hand) - Number(a.on_hand));
            return a.length
              ? h(g.toLowerCase()) +
                  a.map((x) => (isBatch(x.name) ? batchRow(x.name) : stockRow(x.name))).join('')
              : '';
          })
          .join('') || nothing('No matches in this group.')) +
        row('wines', 'Wine service', S.wines.size + ' being served')
      );
    }
    const purchases = stock.filter(
      (x) =>
        !S.stock.has(x.name) &&
        match(x) &&
        freq(x.name) &&
        (category === 'Prep'
          ? isBatch(x.name)
          : buyable(x.name) &&
            (category === 'cab'
              ? ['Spirits', 'Liqueurs & bitters', 'Pantry'].includes(x.group_name)
              : !category || category === x.group_name)),
    );
    const now = (n) => pool().filter((d) => !ready(d) && need(d).lacks.every((g) => g.includes(n)));
    const ranked = purchases
      .map((x) => ({ n: x.name, list: (activeUses[x.name] || []).filter((d) => !d.house), now: now(x.name) }))
      .filter((x) => x.list.length);
    ranked.sort(
      (a, b) =>
        (S.rank ? b.now.length - a.now.length : 0) || b.list.length - a.list.length || a.n.localeCompare(b.n),
    );
    const quick = ranked.filter((x) => x.now.length);
    head += topLine(
      opts(
        'shop',
        'Shop group',
        { '': 'All purchases', cab: 'Cabinet staples', Fresh: 'Fresh', Prep: 'Prep' },
        category,
      ),
      act('dashi', 'Dashi list · ' + S.listed.size),
    );
    if (category === 'Prep')
      return (
        head +
        small('Check each batch when it’s ready to pour.') +
        (ranked.map((x) => batchRow(x.n)).join('') || nothing('No outstanding preparations.'))
      );
    const renderItem = (x) =>
      row(
        'item:' + idx(x.n),
        x.n,
        'Used in ' +
          x.list.length +
          ' · ' +
          x.now.length +
          ' ready with this purchase' +
          (S.listed.has(x.n) ? ' · Listed' : ''),
      );
    return (
      head +
      tabs(['Most uses', 'Ready with one'], S.rank, 'rank') +
      small('Counts reflect book recipes in rotation, including allowed alternatives.') +
      (S.rank === 0 && quick.length
        ? h('buy one, make a drink') +
          quick.map((x) => row('item:' + idx(x.n), x.n, x.now.map((d) => dname(d)).join(', '))).join('')
        : '') +
      (ranked.length
        ? h(S.rank ? 'ready with one first' : 'most uses') + ranked.map(renderItem).join('')
        : nothing('No missing purchases match.'))
    );
  }
  function filters() {
    return (
      title('filter drinks') +
      [
        [
          'status',
          'Show',
          {
            '': 'All drinks',
            ready: 'Ready now',
            one: 'One purchase away',
            prep: 'Needs preparation',
            active: 'In rotation',
            aside: 'Set aside',
            edited: 'My versions',
          },
        ],
        [
          'base',
          'Spirit',
          {
            '': 'Any spirit',
            gin: 'Gin',
            brandy: 'Brandy',
            rum: 'Rum',
            whiskey: 'Whiskey',
            agave: 'Agave',
            vodka: 'Vodka',
            low: 'Low proof',
          },
        ],
        ['source', 'Book', { '': 'All books', ...mapping(uniq(library.map((d) => d.source_book))) }],
      ]
        .map(([k, l, opt]) => '<label class=label>' + l + opts(k, l, opt, S[k]) + '</label>')
        .join('') +
      act('back', 'Show drinks', 'primary') +
      act('clear', 'Clear search and filters')
    );
  }
  function fresh() {
    const f = stock.filter((i) => isFresh(i.name)),
      checked = f.filter((i) => S.stock.has(i.name));
    return (
      title('fresh check') +
      p('These checks stay saved until you change them. Check amounts before guests arrive.') +
      h(checked.length + ' checked') +
      f
        .slice()
        .sort((a, b) => Number(b.on_hand) - Number(a.on_hand))
        .map((i) => stockRow(i.name))
        .join('') +
      act('back', 'Done', 'primary')
    );
  }
  function itemView(n) {
    const all = uses[n] || [],
      a = all.filter((d) => !d.house && active(d));
    const wins = a.filter((d) => !ready(d) && need(d).lacks.every((g) => g.includes(n)));
    const batch = isBatch(n),
      x = info[n];
    return (
      title(n) +
      small(batch ? prepMeta(x) : x.group_name + (x.bottle ? ' · ' + x.bottle : '')) +
      (batch ? prepExtras(x) : '') +
      (batch
        ? check('stock:' + idx(n), 'Batch ready', S.stock.has(n), 'Mark only after you’ve made it.') +
          note('<b>' + batchInfo(n) + '</b>') +
          (x.unknown
            ? p('The formula on p. ' + x.unknown + ' was not in the photos. No purchases inferred.')
            : h('ingredients')) +
          (x.formula ? list(x.formula, 'ul') : '') +
          x.parts
            .map((g) =>
              g.length === 1
                ? isBatch(g[0])
                  ? batchRow(g[0])
                  : stockRow(g[0])
                : fold(g.join(' or '), g.map(stockRow).join(''), true),
            )
            .join('') +
          (x.prep?.length ? h('preparation') + list(x.prep) : '') +
          (x.photos?.length
            ? fold(
                'Source notes',
                small(e(x.printed)) +
                  small(x.photos.map(e).join(' · ')) +
                  (x.remarks?.length ? list(x.remarks.map(e), 'ul') : ''),
              )
            : '') +
          parents(n) +
          (!S.stock.has(n) && x.parts.some((g) => !g.some((y) => S.stock.has(y)))
            ? act('cartBatch:' + idx(n), 'Review batch purchases', 'primary')
            : '')
        : check('stock:' + idx(n), 'On hand', S.stock.has(n), S.listed.has(n) ? 'On Dashi list' : '') +
          (!S.stock.has(n)
            ? note(
                '<b>Used in ' +
                  a.length +
                  ' in rotation</b>' +
                  p(
                    wins.length
                      ? 'Ready with this purchase · ' + wins.map((d) => dname(d)).join(', ')
                      : 'No drinks in rotation are ready with this purchase alone.',
                  ),
              ) +
              (S.listed.has(n)
                ? act('dashi', 'View Dashi list')
                : act('cartItem:' + idx(n), 'Review purchase', 'primary'))
            : '')) +
      h('used in ' + all.length) +
      small('Includes house drinks, allowed swaps and batch ingredients. Each drink counts once.') +
      all.map((d) => drinkRow(d, source(d) + (active(d) ? '' : ' · Set aside'), shortage(need(d)))).join('')
    );
  }
  function houseView(d) {
    const r = need(d);
    return (
      '<div class=flex><div class=hero>' +
      drinkIcon(d) +
      '</div>' +
      title(dname(d)) +
      '</div>' +
      p(d.glassLabel + ' · ' + d.garnish) +
      compareLink(d) +
      note(em(r.ready ? 'Ready' : r.buy.join(', ') || 'Check essentials')) +
      (d.id === 207
        ? h('available pairs') +
          p(
            pairs
              .filter((a) => a.every((n) => S.stock.has(n)))
              .map((g) => g.join(' + '))
              .join(', ') || 'No complete pairs in stock.',
          )
        : '') +
      list(d.ingredients, 'ul') +
      h('make it') +
      list(d.steps) +
      h('check stock') +
      uniq([...d.keys, ...(d.id === 207 ? pairs.flat() : [])])
        .map(stockRow)
        .join('') +
      check(
        'service:' + d.id,
        'Offer on main menu',
        !S.disabled.has(d.id),
        'The board also checks stock before serving.',
      )
    );
  }
  const findChosen = (x, on) => x.pick.find((n) => on.has(n)) || x.pick[0];
  const mappedLabel = (x, n) =>
    x.detail && norm(x.detail) !== norm(n) && !norm(x.detail).includes(norm(n)) ? 'Stock · ' + n : '';
  function ingredientLine(x, on = S.stock) {
    let n = findChosen(x, on),
      other = x.alternative && n !== x.item;
    let text = other ? n : x.detail || x.item;
    let detail = [
      x.context,
      x.options ? 'Choose one · ' + x.options.join(', ') : '',
      mappedLabel(x, n),
      other ? 'Book · ' + (x.detail || x.item) : x.alternative ? 'Also allowed · ' + x.alternative : '',
      info[n].bottle && on.has(n) ? 'On hand · ' + info[n].bottle : '',
      !on.has(n) ? (isBatch(n) ? batchInfo(n) : 'Missing') : '',
    ].filter(Boolean);
    return act(
      (isBatch(n) ? 'batch:' : 'item:') + idx(n),
      '<span><b>' + (x.amount || '') + ' ' + text + '</b>' + small(detail.join(' · ')) + '</span>' + arrow,
      'row',
    );
  }
  function referenceRow(x) {
    const label = e(x.name) + (x.page ? ' · p. ' + e(x.page) : ''),
      sub = e(x.relation);
    const options = [
      ...data.mee
        .filter((d) => d.name === x.name && (!x.page || d.pages.includes(x.page)))
        .map((d) => 'drink:' + d.id),
      ...prepList()
        .filter(
          (i) =>
            i.page &&
            norm(i.printed || i.name.replace('Meehan’s ', '')) === norm(x.name) &&
            (!x.page || x.page == i.page),
        )
        .map((i) => 'batch:' + i.id),
    ];
    return options.length === 1 ? row(options[0], label, sub) : p(label + small(sub));
  }
  function detail(d) {
    if (d.house) return houseView(d);
    const t = need(d),
      ver = S.versions[d.id],
      m = ver?.enabled;
    const meta = [d.source_book, d.source_page].filter(Boolean).join(' · ');
    return (
      '<div class=flex><div class=hero>' +
      drinkIcon(d) +
      '</div><div>' +
      title(dname(d)) +
      small(d.id >= 47 ? source(d) : d.source_bar || d.source_book) +
      '</div></div>' +
      compareLink(d) +
      p(e(desc(d))) +
      small(
        (d.glassLabel || (d.glass === 'unspecified' ? 'Glass unspecified' : pretty(d.glass))) +
          (d.printed?.some((x) => /for garnish/i.test(x.detail)) && garnish(d) !== 'None'
            ? ''
            : ' · ' + (garnish(d) === 'None' ? 'No garnish' : (garnish(d) ?? 'Garnish unspecified'))),
      ) +
      (ver ? tabs(['Book recipe', 'My version'], Number(m), 'version') : '') +
      note(
        topLine('<b>' + shortage(t) + '</b>', act('edit:' + d.id, ver ? 'Edit version' : 'My version')) +
          (m && ver.note ? p(e(ver.note)) : '') +
          (t.alone.length
            ? small((S.rule.reach ? 'No immediate reuse · ' : 'Only for this drink · ') + t.alone.join(', '))
            : '') +
          (t.shared.length
            ? small((S.rule.reach ? 'Reuse now · ' : 'Also used elsewhere · ') + t.shared.join(', '))
            : '') +
          (t.buy.length
            ? act('cartDrink:' + d.id, 'Review ' + nword(t.buy.length, 'purchase'), 'primary')
            : '') +
          (t.batches.length ? t.batches.map((n) => batchRow(n)).join('') : ''),
      ) +
      topLine(
        act((active(d) ? 'away:' : 'restore:') + d.id, active(d) ? 'Set aside' : 'Restore to rotation'),
        pinBtn(d),
      ) +
      (active(d) && flags(t).length
        ? act(
            (S.keep.has(d.id) ? 'unpinKeep:' : 'keep:') + d.id,
            S.keep.has(d.id) ? 'Allow future review' : 'Always keep in rotation',
          )
        : '') +
      matchesView(d) +
      h('ingredients') +
      lines(d)
        .map((x) => ingredientLine(x))
        .join('') +
      (d.ice ? small(d.ice) : '') +
      (d.yield ? small('Yield · ' + d.yield) : '') +
      d.ingredients
        .filter((x) => x.equipment)
        .map((x) => p((x.amount || '') + ' ' + x.item + small(e(x.detail))))
        .join('') +
      h('make it') +
      list(steps(d)) +
      (d.note ? p(e(d.note)) : '') +
      h('source') +
      p(meta) +
      (d.source_address ? small(d.source_bar + ' · ' + d.source_address) : '') +
      (d.id >= 47
        ? small('Printed as ' + e(d.name)) +
          small(e(d.section)) +
          small(e(d.venue)) +
          small(e(d.credit)) +
          (d.origin ? fold('Origin', p(e(d.origin))) : '') +
          (d.logic ? fold('Logic', p(e(d.logic))) : '') +
          fold('Hacks', list((d.hacks || []).map(e), 'ul')) +
          (d.references?.length ? fold('References', d.references.map(referenceRow).join('')) : '') +
          (d.photos?.length
            ? fold(
                'Private extraction notes',
                small(d.photos.map(e).join(' · ')) +
                  (d.printed.some((i) => i.prep)
                    ? p(
                        'All required preparations are linked. These original notes predate the extra prep photos.',
                      )
                    : '') +
                  '<div class="raw-review">' +
                  list(d.review.map(e), 'ul') +
                  '</div>',
              )
            : '')
        : '') +
      (ver
        ? fold(
            'As printed',
            list(
              d.ingredients.map((x) => (x.amount || '') + ' ' + (x.detail || x.item)),
              'ul',
            ) +
              (d.garnish ? p(d.garnish) : '') +
              list(d.method),
          )
        : '') +
      (t.buy.length
        ? h('where else can I use it?') +
          t.buy
            .map((n) => row('item:' + idx(n), n, nword(reuse(n), 'drink') + ' in library and house menu'))
            .join('')
        : '') +
      row('night', 'Tonight’s specials', nword(S.night.length, 'drink') + ' selected')
    );
  }
  function versionEdit(d) {
    const a = d.ingredients.find((x) => x.alternative);
    return (
      title('my version') +
      p(dname(d) + ' · ' + source(d)) +
      small(
        'Save a personal choice for stock checks, shopping and orders. You can switch back to the book at any time.',
      ) +
      (a
        ? '<label class=label>Preferred ingredient' +
          opts(
            'pick',
            'Preferred ingredient',
            { '': 'Use what’s on hand', [a.item]: a.item, [a.alternative]: a.alternative },
            v.pick,
          ) +
          '</label>'
        : '') +
      (d.id === 16
        ? check('omit', 'Leave off the gold leaf', v.omit, 'This removes it from shopping and the method.')
        : !a
          ? p('This recipe has no printed swaps. Add a maker’s note to your version.')
          : '') +
      '<label class=label>Maker’s note<textarea id=maker maxlength=400 rows=4 placeholder="What would you do differently?">' +
      e(v.note) +
      '</textarea></label>' +
      small('Notes appear on the recipe and ticket. Only explicit ingredient choices affect stock.') +
      act('saveVersion', 'Save and use my version', 'primary') +
      act('back', 'Cancel')
    );
  }
  function more() {
    return (
      title('more') +
      row('archive', 'Recipe archive', 'All drinks, versions and prep') +
      row('groups', 'Review duplicates', 'Choose which versions to feature') +
      row('preps', 'Prep library', 'Bar, café and shared batches') +
      row(
        'cab:0',
        'Secret menu',
        library.filter(ready).length +
          ' book recipes ready · ' +
          library.filter((d) => need(d).buy.length === 1 && !need(d).batches.length).length +
          ' one purchase away',
      ) +
      row('rotation', 'Rotation', review().length + ' to review · ' + S.aside.size + ' set aside') +
      row('plan', 'Plan for guests') +
      row('night', 'Tonight’s specials', S.live.length + ' on the main menu') +
      row('board', 'Menu preview', 'Household and guest views') +
      row('dashi', 'Dashi list', S.listed.size + ' pending') +
      row('wines', 'Wine service', S.wines.size + ' being served') +
      row('tickets', 'Preview tickets', S.tickets.length + ' orders') +
      h('house menu') +
      houses
        .map((d) => drinkRow(d, d.glassLabel, S.disabled.has(d.id) ? 'Paused' : shortage(need(d))))
        .join('')
    );
  }

  const families = [
    [
      'French 75',
      [1, 84],
      'Keep one in rotation',
      'Moneygun’s gin option fits your cabinet, and the orange and honey syrup sets it apart. The version adapted from Judge Jr. skips that batch if its simple syrup is ready.',
    ],
    [
      'Old Fashioned',
      [200, 16, 21, 41, 116],
      'Keep several',
      'House and Gilt both use rye. Ritz uses bourbon and gold leaf. John’s uses blanc vermouth. Plátanos has a rum base and mole bitters. The two rye versions are the closest match.',
    ],
    [
      'Hemingway Daiquiri',
      [69, 70],
      'Shaken in rotation',
      'La Florida’s version is blended. Jim Meehan’s shaken version uses different measures. The book gives glassware and garnish only for the blended one.',
    ],
    [
      'Tommy’s Margarita',
      [118, 119],
      'Keep both sources',
      'The restaurant version squeezes a whole lime and uses proprietary agave syrup. I’d start with the measured book version.',
    ],
    [
      'Gold Coast',
      [204, 50],
      'Different drinks',
      'A rye and IPA drink and a vodka drink with dill share a name. Keep the labels distinct.',
    ],
    [
      'Gimlet',
      [2, 85],
      'Compare methods',
      'Chicago uses lime and powdered sugar. Meehan’s uses a lime cordial and stirs it.',
    ],
    [
      'Negroni',
      [206, 75, 33, 115],
      'Compare the classics',
      'Check the two classic builds together. The pale Polka Dot and rum-based East India have distinct ingredient lists.',
    ],
    [
      'Daiquiri',
      [202, 107, 26],
      'Compare the classics',
      'Keep the house and book specs on file. Amaro Daiquiri is a separate, rum-free variation.',
    ],
    [
      'Gin & Tonic',
      [201, 86],
      'One everyday pick',
      'The house pour adds lime juice. Keep the Plymouth and lime wedge version in rotation too.',
    ],
    [
      'Espresso Martini',
      [203, 4],
      'Compare both',
      'Try Beatrix as the next house pour. It uses half the vodka, adds ½ oz Licor 43 and swaps simple for Demerara. Only the 43 is missing from the saved cabinet.',
    ],
    [
      'Margarita',
      [120, 118, 119, 44, 14],
      'Related drinks',
      'Compare the orange liqueur, agave, Aperol and house versions before deciding.',
    ],
  ];
  const comparisonFor = (d) => families.findIndex((g) => g[1].includes(d.id));
  const compareLink = (d) =>
    comparisonFor(d) < 0 ? '' : act('compare:' + comparisonFor(d), 'Compare versions →');
  function groupsView() {
    return (
      title('review duplicates') +
      p('Your 23 choices are loaded. Every recipe stays in the archive.') +
      (S.aside.size || Object.keys(S.votes).length
        ? row(
            'decisions',
            'Review my choices',
            Object.keys(S.votes).length + ' groups reviewed · ' + S.aside.size + ' set aside',
          )
        : '') +
      families
        .map(([label, ids, hint], i) =>
          row('compare:' + i, label, ids.length + ' versions · ' + (S.votes[i] ? 'Reviewed' : hint)),
        )
        .join('') +
      h('prep and bottles') +
      row('preps', 'Check formulas', 'House and book syrups stay separate') +
      fold(
        'Three bottle matches',
        p(
          'The two spellings of Dolin share one stock check. Banks and Lustau still need review. All printed names are preserved.',
        ) +
          list(
            [
              'Dolin blanc vermouth and Dolin Blanc vermouth',
              'Banks 5-Island rum and Banks 5-Island white rum',
              'Lustau Capataz Andrés Deluxe cream sherry, with two word orders',
            ],
            'ul',
          ),
      )
    );
  }
  function decisions() {
    const ids = Object.keys(S.votes).map(Number);
    const picked = uniq([...ids.flatMap((i) => families[i][1]), ...S.aside, ...S.keep])
      .map(drink)
      .filter((d) => !d.house)
      .sort(byName);
    const recap = [
      'Daizu rotation review',
      'Keep all original recipes in the archive.',
      ...picked.map(
        (d) =>
          (S.aside.has(d.id) ? 'Set aside' : S.keep.has(d.id) ? 'Always keep' : 'In rotation') +
          ' · ' +
          dname(d) +
          ' · ' +
          source(d),
      ),
    ].join('\n');
    return (
      title('my choices') +
      p('Every version stays in the archive.') +
      (picked.length
        ? fold(
            'Save my decisions',
            small('Select and copy these notes.') +
              '<textarea id="recap" rows="6" readonly aria-label="My rotation decisions">' +
              e(recap) +
              '</textarea>' +
              act('highlight', 'Select all notes'),
          )
        : '') +
      (ids.length
        ? h('reviewed groups') +
          ids
            .map((i) => {
              let [label, j] = families[i];
              return row(
                'compare:' + i,
                label,
                j.filter((a) => a < 200 && active(drink(a))).length +
                  ' of ' +
                  j.filter((a) => a < 200).length +
                  ' book versions in rotation',
              );
            })
            .join('')
        : '') +
      h(S.aside.size + ' set aside') +
      ([...S.aside]
        .map(drink)
        .sort(byName)
        .map(
          (d) =>
            '<div class=pair>' +
            drinkRow(d) +
            act(
              'restore:' + d.id,
              'Restore',
              'link',
              'aria-label="Restore ' + e(dname(d)) + ' ' + e(source(d)) + '"',
            ) +
            '</div>',
        )
        .join('') || p('Nothing set aside.')) +
      row('groups', 'All groups')
    );
  }
  const inComparison = (d) => (d.house ? inService(d) : active(d));
  const cardLabel = (d) => (d.house ? 'House' : d.versionCaption || d.source_bar || d.name);
  const shortSpec = (d) =>
    d.house
      ? d.ingredients
      : d.ingredients.map(
          (i) =>
            [i.amount, i.detail || i.item].filter(Boolean).join(' ') +
            (i.alternative ? ' or ' + i.alternative : ''),
        );
  function compareView() {
    const [label, ids, hint, reason] = families[v.id],
      ds = ids.map(drink);
    const pair = ds.length === 2;
    const selected = v.selected;
    const change = ds.filter((d) => !d.house && active(d) !== selected.includes(d.id));
    return (
      topLine(title(label), act('groups', 'All groups')) +
      small(S.votes[v.id] ? 'Reviewed' : 'Suggestion · ' + hint) +
      p(reason) +
      '<div class="' +
      (pair ? 'compare' : 'many') +
      '">' +
      ds
        .map(
          (d) =>
            '<div class=spec><div class=g>' +
            drinkIcon(d) +
            '</div><b>' +
            (pair ? cardLabel(d) : dname(d)) +
            '</b>' +
            small(
              d.house
                ? 'Regular menu'
                : (d.id < 47 ? 'Chicago' : 'Meehan’s') + (d.source_page ? ' · ' + d.source_page : ''),
            ) +
            em((d.house ? '' : active(d) ? 'In rotation · ' : 'Set aside · ') + shortage(need(d))) +
            (pair
              ? '<div class=measure>' +
                shortSpec(d).map(e).join('<br>') +
                '</div>' +
                small(
                  [d.glassLabel || d.glass, d.garnish === 'None' ? 'No garnish' : d.garnish]
                    .filter((x) => x && x !== 'unspecified')
                    .join(' · '),
                )
              : p(d.house ? shortSpec(d).map(e).join(' · ') : desc(d))) +
            act('drink:' + d.id, 'Full recipe →') +
            '</div>',
        )
        .join('') +
      '</div>' +
      h('keep in rotation') +
      small('Uncheck a version to set it aside. Your archive and house menu stay intact.') +
      ds
        .map((d) =>
          d.house
            ? row('drink:' + d.id, dname(d), 'House menu · ' + (inService(d) ? 'Enabled' : 'Paused'))
            : check('selectVer:' + d.id, pair ? cardLabel(d) : dname(d), selected.includes(d.id), source(d)),
        )
        .join('') +
      (change.length
        ? note(
            change
              .map(
                (d) =>
                  '<div>' +
                  em((selected.includes(d.id) ? 'Restore ' : 'Set aside ') + dname(d)) +
                  ' ' +
                  small(source(d)) +
                  '</div>',
              )
              .join(''),
          )
        : p('No rotation changes.')) +
      act(
        'applyGroup',
        change.length ? 'Apply ' + nword(change.length, 'change') : 'Keep choices and mark reviewed',
        'primary',
      ) +
      act('groups', 'Review other groups')
    );
  }
  const prepList = () => stock.filter((i) => isBatch(i.name) || i.houseFormula);
  const cafeTitle = (d) => d.name.toLowerCase().replace(/(^|\s)\w/g, (a) => a.toUpperCase());
  const prepScope = (x) => S.scope[x.id] ?? (x.shared ? 2 : 0);
  const prepMeta = (x) =>
    [
      x.page ? 'Meehan’s · p. ' + x.page : x.houseFormula ? 'House formula' : 'Chicago Cocktails',
      x.output ? 'Makes ' + x.output : '',
      x.lead,
    ]
      .filter(Boolean)
      .join(' · ');
  const parents = (n) => {
    const arr = stock.filter((i) => i.parts?.some((g) => g.includes(n)));
    return arr.length ? h('also in') + arr.map((x) => batchRow(x.name)).join('') : '';
  };
  function prepExtras(x) {
    return (
      '<label class=label>Show this formula in' +
      opts('share', 'Show formula in', ['Bar', 'Café', 'Bar and café'], prepScope(x)) +
      '</label>' +
      small('One batch check follows the formula wherever it appears.') +
      (x.name === 'Meehan’s honey syrup' ? p('House Gold Coast uses a separate 3 to 1 honey syrup.') : '') +
      (x.name === 'Horchata'
        ? p('Horchata can be shared. Café Arroz is a tequila cocktail and stays in Bar.')
        : '')
    );
  }
  function prepScreen() {
    const i = v.tab || 0,
      q = S.q.preps || '';
    const shown = prepList().filter(
      (x) =>
        (!i ||
          (i === 3 && prepScope(x) === 2) ||
          (i === 1 && prepScope(x) !== 1) ||
          (i === 2 && prepScope(x) !== 0)) &&
        matches(
          q,
          x.name,
          x.printed,
          x.formula,
          prepMeta(x),
          x.parts?.flat(),
          (uses[x.name] || []).map((d) => d.name),
        ),
    );
    const cafe = data.cafeSyrups.filter((x) => (i === 0 || i === 2) && matches(q, x.label, 'café syrup'));
    return (
      topLine(title('prep library'), act('archive', 'Archive')) +
      search('preps', 'Syrup, ingredient or drink') +
      tabs(['All', 'Bar', 'Café', 'Shared'], i, 'ptab') +
      p('A shared batch has one recipe and one stock check. Different formulas stay separate.') +
      (shown.length || cafe.length ? setsForPrep(shown, cafe) : nothing('No preparations match.')) +
      row('draft', 'Save a source', 'Keep a book page or a TikTok link for later')
    );
  }
  function setsForPrep(shown, cafe) {
    const syr = (x) => /syrup|house sugar|cordial/i.test(x.name);
    return (
      [
        ['syrups & cordials', shown.filter(syr)],
        ['other preparations', shown.filter((x) => !syr(x))],
      ]
        .map(([a, arr]) => (arr.length ? h(a) + arr.sort(byName).map(prepEntry).join('') : ''))
        .join('') +
      (cafe.length
        ? h('café batch records') +
          small('Existing café flavors. The saved dates and availability are outside this bar snapshot.') +
          cafe.map(cafeEntry).join('')
        : '')
    );
  }
  const cafeEntry = (x) =>
    row(
      'cafeSyrup:' + data.cafeSyrups.indexOf(x),
      pretty(x.label) + ' syrup · Café',
      x.seasonal ? 'Seasonal · Formula unlinked' : 'Formula unlinked',
    );
  const prepEntry = (x) =>
    row(
      'batch:' + x.id,
      x.name,
      [
        x.page ? 'Meehan’s' : x.houseFormula ? 'House' : 'Chicago',
        prepScope(x) === 2 ? 'Shared' : '',
        S.stock.has(x.name) ? 'Batch ready' : x.parts ? batchInfo(x.name) : 'Check stock',
      ]
        .filter(Boolean)
        .join(' · '),
    );
  function archive() {
    const i = v.tab || 0,
      q = S.q.archive || '',
      k = S.categories.archive || '';
    let rows = [];
    if (!i || i === 1)
      for (let d of [...library, ...houses]) {
        if (!searchDrink(q, d) || (k && k !== (d.house ? 'house' : d.id < 47 ? 'chi' : 'mee'))) continue;
        rows.push([
          dname(d),
          drinkRow(d, source(d), !active(d) ? 'Set aside' : d.house ? '' : ready(d) ? 'Ready' : ''),
        ]);
      }
    if ((!i || i === 2) && (!k || k === 'house'))
      data.cafe.forEach((x, j) => {
        if (matches(q, x.name, x.note, x.base))
          rows.push([x.name, row('coffee:' + j, cafeTitle(x), 'Café · House')]);
      });
    if (!i || i === 3) {
      for (const it of prepList())
        if (
          (!k || k === (it.page ? 'mee' : it.houseFormula ? 'house' : 'chi')) &&
          matches(q, it.name, it.printed, prepMeta(it), it.formula, it.parts?.flat())
        )
          rows.push([it.name, prepEntry(it)]);
      if (!k || k === 'house')
        for (const x of data.cafeSyrups)
          if (matches(q, x.label, 'café syrup')) rows.push([x.label, cafeEntry(x)]);
    }
    const notes = S.drafts.filter(
      (x) => matches(q, x.name, x.ref, x.text) && (!i || i == x.kind) && (!k || k === x.src),
    );
    for (const a of notes)
      rows.push([a.name, row('saved:' + S.drafts.indexOf(a), e(a.name), 'Saved source · Draft')]);
    return (
      topLine(title('archive'), act('draft', 'Save source')) +
      search('archive', 'Search drinks, bars and people') +
      tabs(['All', 'Bar', 'Café', 'Prep'], i, 'arcTab') +
      topLine(
        opts(
          'archive',
          'Source',
          {
            '': 'All sources',
            chi: 'Chicago',
            mee: 'Meehan’s',
            house: 'House',
            tiktok: 'TikTok',
            book: 'Other book',
          },
          k,
        ),
        act('groups', 'Review duplicates'),
      ) +
      (i === 3 ? row('preps', 'Prep library', 'Bar, café and shared batches') : '') +
      small(nword(rows.length, 'entry', 'entries') + ' · Includes recipes set aside') +
      (rows
        .sort((a, b) => norm(a[0]).localeCompare(norm(b[0])))
        .map((x) => x[1])
        .join('') || nothing('No entries match.'))
    );
  }
  function draft() {
    return (
      title('save a source') +
      p('Collect a recipe for review. A draft won’t affect shopping or service.') +
      '<label class=label>Recipe name<input id=dname maxlength=100 value="' +
      e(v.name) +
      '"></label>' +
      '<label class=label>Type' +
      opts('kind', 'Type', { 1: 'Cocktail', 2: 'Café drink', 3: 'Prep' }, v.kind || 1) +
      '</label>' +
      '<label class=label>Source' +
      opts('src', 'Source', { tiktok: 'TikTok', book: 'Other book', house: 'House' }, v.src || 'tiktok') +
      '</label>' +
      '<label class=label>Link or book and page<input id=dref maxlength=500 value="' +
      e(v.ref) +
      '"></label><label class=label>Ingredients and method<textarea id=dtext maxlength=50000 rows=4>' +
      e(v.text) +
      '</textarea></label>' +
      act('saveDraft', 'Save draft', 'primary') +
      small('No link is opened or downloaded.')
    );
  }
  function coffeeView(d) {
    return (
      title(cafeTitle(d)) +
      p(d.note) +
      list(d.base, 'ul') +
      (d.hot ? h('hot') + list(d.hot) : '') +
      (d.iced ? h('iced') + list(d.iced) : '') +
      row('cafePrep', 'Café prep', 'Syrups and shared formulas')
    );
  }
  function matchesView(d) {
    const proposed = d.ingredients.filter((x) => x.candidate && x.candidate !== 'Canned pineapple juice');
    if (!proposed.length) return '';
    return fold(
      'Review stock matches · ' + proposed.length,
      p(
        'Confirm only if your stock matches the printed requirement. Your choice affects this recipe alone.',
      ) +
        proposed
          .map((x) =>
            check(
              'accept:' + x.position,
              x.detail,
              !!S.confirm[d.id + '-' + x.position],
              'Use ' + x.candidate + (info[x.candidate].bottle ? ' · ' + info[x.candidate].bottle : ''),
            ),
          )
          .join(''),
    );
  }

  // Bounded search over complete recipe baskets. Always rescore the actual picks.
  function suggest(rows, on, eligible, cap) {
    const bit = (n) => 1n << BigInt(idx(n));
    const targets = rows
      .map(({ r, d }) => {
        const paths =
          d.id === 207
            ? pairs.map((pair) => ['Soda water', ...pair].filter((n) => !on.has(n)).map((n) => [n]))
            : [r.choices];
        let sets = [];
        for (const path of paths) {
          let ps = [[]];
          for (const g of path) ps = ps.flatMap((p) => g.filter(eligible).map((x) => uniq([...p, x])));
          sets.push(...ps.filter((a) => a.length && a.length <= cap));
        }
        return {
          d,
          sets,
          ready: !r.batches.length,
          masks: sets.map((a) => a.reduce((m, n) => m | bit(n), 0n)),
        };
      })
      .filter((x) => x.sets.length);
    const unique = new Map();
    for (const t of targets) t.masks.forEach((x, i) => unique.set(x, t.sets[i]));
    const wins = Array.from({ length: cap + 1 }, () => new Map());
    let best = { score: 0, list: [], mask: 0n };
    wins[0].set(0n, best);
    for (let i = 0; i < cap; i++) {
      const beam = [...wins[i].values()].sort((a, b) => b.score - a.score).slice(0, 75);
      for (let obj of beam) {
        for (let [part, items] of unique) {
          const mask = obj.mask | part;
          if (mask === obj.mask || items.length > cap) continue;
          const list = uniq([...obj.list, ...items]),
            k = list.length;
          if (k > cap || wins[k].has(mask)) continue;
          let score = -k * 1000;
          for (const t of targets) {
            for (const m of t.masks)
              if ((mask & m) === m) {
                score += 1e8 + (t.ready ? 1e5 : 0) + (t.d.house ? 100 : 0);
                break;
              }
          }
          score += list.reduce((a, n) => a + Math.min(10, freq(n)), 0);
          const a = { score, list, mask };
          wins[k].set(mask, a);
          if (score > best.score) best = a;
        }
      }
    }
    return best.list;
  }

  const inService = (d) => !S.disabled.has(d.id),
    addSet = (on, more) => new Set([...on, ...more]);
  const housePool = () => houses.filter(inService);
  function planData() {
    const t = S.plan,
      on = t.empty ? new Set([...S.stock].filter((n) => !isFresh(n))) : S.stock;
    const targets = [...(t.scope === 1 ? [] : housePool()), ...(t.scope === 2 ? [] : pool())];
    const key = JSON.stringify([t.scope, t.empty, t.cap, t.fresh, t.skip]);
    let basket = cache.get(key);
    if (!basket) {
      const eligible = (n) => buyable(n) && (!t.fresh || isFresh(n)) && !t.skip.includes(n);
      const candidates = targets
        .map((d) => ({ d, r: need(d, on, [], t.skip) }))
        .filter(({ d, r }) => !r.block && r.buy.length > 0 && r.buy.length <= t.cap);
      const benefit = ({ r }) => r.buy.reduce((k, n) => k + Math.min(8, freq(n)), 0) / r.buy.length;
      candidates.sort((a, b) => Number(!!b.d.house) - Number(!!a.d.house) || benefit(b) - benefit(a));
      basket = suggest(candidates, on, eligible, t.cap);
      basket.sort(
        (a, b) => Number(isFresh(b)) - Number(isFresh(a)) || freq(b) - freq(a) || a.localeCompare(b),
      );
      cache.set(key, basket);
    }
    const selected = basket.filter((n) => !t.off.includes(n)),
      after = addSet(on, selected);
    const potential = targets.filter((d) => !need(d, on).ready && need(d, after).ready);
    const prep = targets.filter((d) => {
      let r = need(d, after);
      return !r.ready && !r.block && !r.buy.length && need(d, on).buy.length;
    });
    const house = housePool().filter((d) => need(d, after).ready),
      priv = pool().filter((d) => need(d, after).ready);
    return { basket, selected, on, after, potential, prep, house, priv };
  }
  function planView() {
    const t = S.plan,
      z = planData(),
      { basket, selected, on, house, priv, after } = z;
    const current = housePool().filter((d) => need(d, on).ready).length,
      pri = pool().filter((d) => need(d, on).ready).length;
    const affected = housePool().filter((d) => !need(d, on).ready);
    const pending = housePool().filter((d) => !need(d, after).ready);
    return (
      title('plan for guests') +
      tabs(['Both', 'Private only', 'House only'], t.scope, 'scope') +
      '<div class=split>' +
      tabs(['All items', 'Fresh only'], +t.fresh, 'freshOnly') +
      tabs(['Up to 5', 'Up to 8'], t.cap === 5 ? 0 : 1, 'limit') +
      '</div>' +
      check(
        'empty',
        'Assume no fresh items',
        t.empty,
        t.empty ? 'Planning only. Your stock stays checked.' : 'Try planning with an empty fridge.',
      ) +
      topLine(
        small([...S.stock].filter(isFresh).length + ' fresh items checked'),
        act('fresh', 'Review fresh'),
      ) +
      '<div class=outcome>' +
      [
        ['House menu', current, house.length, housePool().length],
        ['Private recipes', pri, priv.length, pool().length],
      ]
        .map(
          ([l, a, b, c]) =>
            '<div>' +
            small(l) +
            '<strong>' +
            a +
            ' → ' +
            b +
            '</strong>' +
            small('of ' + c + ' after shopping') +
            '</div>',
        )
        .join('') +
      '</div>' +
      (z.prep.length ? p('Another ' + nword(z.prep.length, 'drink') + ' after prep.') : '') +
      (affected.length
        ? fold(
            affected.length + ' house drinks need attention',
            affected
              .map((d) =>
                drinkRow(
                  d,
                  need(d, on).buy.join(', ') || 'Check stock',
                  pending.includes(d) ? 'Still missing' : 'Covered by list',
                ),
              )
              .join(''),
          )
        : '') +
      (S.night.length
        ? row('night', 'Specials are planned separately', S.night.map((id) => dname(drink(id))).join(' · '))
        : '') +
      h('shopping list') +
      small(
        'Suggested for more drinks within your limit. Ties favor less prep, fewer purchases, then house drinks and shared ingredients.',
      ) +
      (basket.length
        ? basket
            .map(
              (n) =>
                '<div class=pair>' +
                check(
                  'off:' + idx(n),
                  n,
                  selected.includes(n),
                  [freq(n) + ' uses', S.listed.has(n) ? 'On list' : ''].filter(Boolean).join(' · '),
                ) +
                act(
                  'skip:' + idx(n),
                  'Skip & replace',
                  'link',
                  'aria-label="Skip and replace ' + e(n) + '"',
                ) +
                '</div>',
            )
            .join('') +
          small('Uncheck to leave a gap. Skip to look for another pick.') +
          sendBtn(selected) +
          (t.empty
            ? p(
                'Saved fresh items are already on hand and won’t be sent. Update your fresh check to restock them.',
              )
            : '')
        : nothing('No additional drinks fit these choices. Try a different limit or category.')) +
      (t.skip.length ? row('unskip', 'Clear skipped items', t.skip.join(', ')) : '') +
      (z.potential.length
        ? h('ready after shopping') +
          z.potential.map((d) => drinkRow(d, source(d), need(d, on).buy.join(', '))).join('')
        : '') +
      (z.prep.length
        ? h('still needs prep') +
          z.prep
            .map((d) => drinkRow(d, need(d, after).batches.join(', '), need(d, after).delays.join(', ')))
            .join('')
        : '') +
      fold(
        'House coverage',
        housePool()
          .map((d) => drinkRow(d, source(d), shortage(need(d, after))))
          .join(''),
      ) +
      row('night', 'Plan tonight’s specials', 'Choose up to two, including drinks set aside') +
      row('dashi', 'Dashi list', S.listed.size + ' pending')
    );
  }
  function cartData(ds) {
    let items = [],
      groups = [],
      batches = [];
    for (const d of ds) {
      let t = need(d, S.stock, items);
      items = uniq([...items, ...t.buy]);
      groups.push(...t.choices);
      batches.push(...t.batches);
    }
    return { items, groups: groups.filter((g) => g.length > 1), batches: uniq(batches) };
  }
  function cartForView() {
    if (v.single) return { items: S.stock.has(v.single) ? [] : [v.single], groups: [], batches: [] };
    if (v.prep) {
      const { groups: t } = expandNeeds(info[v.prep].parts, S.stock);
      return {
        items: uniq(t.map((g) => g.slice().sort((a, b) => freq(b) - freq(a))[0])),
        groups: t.filter((g) => g.length > 1),
        batches: [v.prep],
      };
    }
    return cartData((v.night ? S.night : [v.id]).map(drink));
  }
  function basketForView() {
    let x = cartForView();
    for (const g of x.groups) {
      const pick = v.picks[g.join('|')];
      if (pick) x.items = uniq(x.items.map((n) => (g.includes(n) ? pick : n)));
    }
    return x;
  }
  const pendingSend = (ns) => uniq(ns).filter((n) => !S.listed.has(n) && !S.stock.has(n));
  function sendBtn(ns) {
    const send = pendingSend(ns),
      count = Math.min(8, send.length);
    return (
      (send.length > 8 ? p('Eight items per send. ' + (send.length - 8) + ' remain for another send.') : '') +
      (send.length
        ? act('send', 'Add ' + nword(count, 'item') + ' to Dashi', 'primary')
        : act('dashi', 'View Dashi list', 'primary')) +
      small('Sending leaves stock unchanged.')
    );
  }
  function cartView() {
    const { items, groups, batches } = basketForView();
    const selected = items.filter((n) => !v.off.includes(n));
    return (
      title('review purchases') +
      p(
        v.single ||
          v.prep ||
          (v.night ? S.night.map((id) => dname(drink(id))).join(' + ') : drink(v.id).name),
      ) +
      groups
        .map(
          (g, i) =>
            '<label class=label>Choose one' +
            opts(
              'swap' + i,
              'Choose one',
              mapping(g),
              items.find((n) => g.includes(n)),
            ) +
            '</label>',
        )
        .join('') +
      (items
        .map((n) =>
          S.listed.has(n)
            ? row('dashi', n, 'Already on Dashi list')
            : check(
                'off:' + idx(n),
                n,
                selected.includes(n),
                reuse(n) === 1 ? 'Only for this drink' : nword(reuse(n), 'use') + ' across the full menu',
              ),
        )
        .join('') || small('No known purchases left.')) +
      (items.length ? sendBtn(selected) : '') +
      (batches.length ? h('finish separately') + batches.map((n) => batchRow(n)).join('') : '') +
      (v.night ? act('night', 'Back to specials') : act('back', 'Back'))
    );
  }
  function dashi() {
    const valid = [...S.listed];
    return (
      title('Dashi list') +
      p('Check what you brought home to update inventory.') +
      (v.sent
        ? note(
            '<b>' +
              nword(v.sent.length, 'item') +
              ' added</b>' +
              small(v.sent.join(', ')) +
              (v.rest ? act('back', 'Review remaining ' + v.rest) : ''),
          )
        : '') +
      (valid.length
        ? topLine(
            h(valid.length + ' pending'),
            act('allReceived', valid.every((n) => v.select.includes(n)) ? 'Select none' : 'Select all'),
          ) +
          valid
            .map(
              (n) =>
                '<div class=pair>' +
                check(
                  'received:' + idx(n),
                  n,
                  v.select.includes(n),
                  S.stock.has(n) ? 'Already stocked' : info[n].group_name,
                ) +
                act('unlist:' + idx(n), 'Remove', 'link', 'aria-label="Remove ' + e(n) + '"') +
                '</div>',
            )
            .join('') +
          act(
            'receive',
            'Mark ' + valid.filter((n) => v.select.includes(n)).length + ' received',
            'primary',
            valid.some((n) => v.select.includes(n)) ? '' : 'disabled',
          )
        : nothing('Nothing pending.')) +
      (S.received.length ? fold('Received · ' + S.received.length, list(S.received, 'ul')) : '') +
      row('night', 'Tonight’s specials', nightStatus()) +
      row('cab:2', 'Back to shopping')
    );
  }
  const pinBtn = (d) =>
    S.night.includes(d.id)
      ? act('remove:' + d.id, 'Remove tonight', 'minor')
      : S.night.length >= 2
        ? act('night', 'Two picked · Edit', 'minor')
        : act('add:' + d.id, 'Feature tonight', 'minor');
  const nightStatus = () =>
    S.night.filter((id) => ready(drink(id))).length + ' of ' + S.night.length + ' picks ready';
  function tonight() {
    const ds = S.night.map(drink),
      cart = cartData(ds),
      can = ds.length && ds.every(ready);
    const shared = cart.items.filter((n) => ds.filter((d) => need(d).buy.includes(n)).length > 1);
    const blocked = ds.filter((d) => !ready(d));
    const activeLive = S.live.filter((id) => ready(drink(id)));
    return (
      title('tonight’s specials') +
      p('Add up to two drinks above the regulars for one occasion. Your rotation stays the same.') +
      (ds.length
        ? ds
            .map(
              (d) =>
                '<div class=pair>' +
                drinkRow(d, source(d), shortage(need(d))) +
                act('remove:' + d.id, 'Remove', 'link', 'aria-label="Remove ' + e(d.name) + '"') +
                '</div>',
            )
            .join('')
        : '') +
      (ds.length < 2
        ? act(
            'choose',
            ds.length ? 'Choose a second drink' : 'Choose a drink',
            ds.length ? 'link' : 'primary',
          )
        : '') +
      (cart.items.length
        ? note(
            '<b>' +
              nword(cart.items.length, 'purchase') +
              ' total</b>' +
              p(cart.items.join(', ')) +
              (shared.length ? small('Shared by both · ' + shared.join(', ')) : '') +
              act('cartNight', 'Review combined list', 'primary'),
          )
        : '') +
      cart.batches.map((n) => batchRow(n)).join('') +
      (ds.length && blocked.length
        ? small('Finish the shopping and batches before featuring these picks.')
        : '') +
      (can && S.live.join() != S.night.join()
        ? act('publish', 'Feature ' + nword(ds.length, 'drink') + ' on main menu', 'primary')
        : '') +
      (S.live.length
        ? note(
            '<b>On the menu now</b>' +
              p(activeLive.map((id) => dname(drink(id))).join(', ') || 'None ready') +
              (activeLive.length < S.live.length ? small('Out-of-stock specials are paused.') : '') +
              act('end', 'End occasion'),
          )
        : '') +
      row(
        'guest',
        'Preview main menu',
        housePool().filter(ready).length + ' regulars · ' + activeLive.length + ' specials',
      ) +
      (houses.filter((d) => inService(d) && !ready(d)).length
        ? fold(
            'Unavailable regulars',
            houses
              .filter((d) => inService(d) && !ready(d))
              .map((d) => drinkRow(d, shortage(need(d))))
              .join(''),
          )
        : '') +
      row('dashi', 'Dashi list', S.listed.size + ' pending') +
      (ds.length && !S.live.length ? act('clearNight', 'Clear picks') : '')
    );
  }
  function choose() {
    const ds = library.filter((d) => !S.night.includes(d.id) && searchDrink(S.q.choose || '', d));
    const shown = ds.filter((d) => [true, ready(d), !active(d)][v.tab || 0]);
    const other = S.night.map(drink),
      prior = cartData(other).items;
    const extra = (d) => cartData([...other, d]).items.length - prior.length;
    return (
      title(other.length ? 'second drink' : 'pick a special') +
      search('choose', 'Drink, bar or ingredient') +
      tabs(['All', 'Ready', 'Set aside'], v.tab || 0, 'chooseTab') +
      (other.length ? p('Extra purchases after ' + dname(other[0]) + '. Shared items count once.') : '') +
      (shown
        .sort(
          (a, b) =>
            Number(ready(b)) - Number(ready(a)) ||
            extra(a) - extra(b) ||
            need(a).batches.length - need(b).batches.length ||
            byName(a, b),
        )
        .map(
          (d) =>
            '<div class=pair>' +
            drinkRow(
              d,
              source(d) + (active(d) ? '' : ' · Set aside'),
              ready(d)
                ? 'Ready'
                : other.length
                  ? '+' + extra(d) + ' purchases' + (need(d).batches.length ? ' · prep' : '')
                  : shortage(need(d)),
            ) +
            act('add:' + d.id, 'Add', 'minor', 'aria-label="Add ' + e(d.name) + '"') +
            '</div>',
        )
        .join('') || nothing('No matching drinks.'))
    );
  }

  let renderer = null,
    taps = 0,
    petTime = 0;
  const boardRows = () => [
    ...S.live
      .map(drink)
      .filter(ready)
      .map((x) => ({ name: x.board_name, display: x.board_name, id: x.id })),
    ...housePool().filter(ready),
  ];
  const privateRows = () =>
    pool()
      .filter(ready)
      .map((d) => ({
        ...d,
        name: d.board_name,
        base:
          lines(d).find((x) => x.alternative_base && findChosen(x, S.stock) === x.alternative)
            ?.alternative_base || d.base,
      }));
  function boardFrame() {
    return (
      '<div id=dez class="phone pal-bar"><div class=menu><div class=mast><div class=brand>' +
      (v.guest ? logo(38) : act('pet', logo(38), 'pet', 'aria-label="Bean"')) +
      '<span class=logo>daizu</span><span class=jp>大豆</span></div>' +
      act('back', 'Exit preview', 'back') +
      '</div><div class=boardMount></div><div id=boardFooter></div></div></div>'
    );
  }
  function drawBoard() {
    const host = $('.boardMount');
    renderer ??= boardKit.makeBoard(host);
    $('#dez').className = 'phone pal-bar' + (v.mo && !v.guest ? '2' : '');
    dev.classList.toggle('dark', !!v.mo && !v.guest);
    const wines = data.wines.map((w, id) => ({ ...w, id, qty: S.wines.has(id) ? 1 : 0 }));
    renderer.draw({
      mode: 'bar',
      more: v.mo,
      lang: 'en',
      visitor: v.guest,
      items: boardRows(),
      recipes: v.guest ? [] : privateRows(),
      pours: wines,
      tablet: false,
    });
    $('#boardFooter').innerHTML =
      (!v.mo && S.wines.size
        ? act('wineList', '<span class=g>' + art.wine + '</span> Wine', 'wineButton')
        : '') +
      (!v.mo
        ? act(
            'swapGuest',
            v.guest ? 'Guest view · Switch to household' : 'Household · Switch to guest',
            'modeSwitch',
          )
        : '');
  }
  function boardAction(a, x, n) {
    const mo = v.mo;
    if (a === 'pick') {
      const d = boardRows().find((x) => x.name === n);
      if (d) startOrder(d.id);
      return;
    }
    if (v.guest && !['pourDrink', 'mback', 'shelfPage'].includes(a)) return;
    if (a === 'pickx') {
      const d = privateRows().find((z) => z.board_name === x);
      if (d) startOrder(d.id);
      return;
    }
    if (a === 'pourDrink') {
      if (S.wines.has(+x)) go('order', { guest: v.guest, wine: +x, qty: 1, strength: 1 });
      return;
    }
    if (a === 'mback') {
      v.mo = v.path.pop() || null;
    }
    if (a === 'mby') {
      v.path.push(structuredClone(mo));
      mo.by = x;
      mo.page = 0;
    }
    if (a === 'mx' || a === 'mall') {
      v.path.push(structuredClone(mo));
      mo.page = 0;
      if (a === 'mx') mo.sel.push(x.split(':'));
      else mo.all = true;
      const hits = privateRows().filter((d) => mo.sel.every(([axis, val]) => boardKit.match(d, axis, val)));
      if (hits.length === 1) {
        v.mo = v.path.pop();
        startOrder(hits[0].id);
        return;
      }
    }
    if (a === 'msurprise') {
      const hits = privateRows();
      if (hits.length) startOrder(hits[Math.floor(Math.random() * hits.length)].id);
      return;
    }
    if (a === 'mpage' || a === 'shelfPage' || a === 'nextAxis') {
      const count =
        a === 'mpage'
          ? privateRows().filter((d) => mo.sel.every(([ax, val]) => boardKit.match(d, ax, val))).length
          : S.wines.size;
      mo.page = (mo.page + 1) % (a === 'nextAxis' ? +x : Math.ceil(count / 7));
    }
    drawBoard();
  }
  const newMenu = (by) => ({ side: 'bar', by, sel: [], page: 0, all: false });
  function testStock(gin, cog) {
    const on = new Set(
      lines(drink(1), {})
        .filter((x) => !x.alternative)
        .map((x) => x.item),
    );
    if (gin) on.add('Gin');
    if (cog) on.add('Cognac');
    return on;
  }
  function startOrder(id, demo = false) {
    const d = drink(id),
      on = demo ? testStock(true, false) : S.stock;
    const chosen = d.house ? [] : lines(d, demo ? {} : S.versions[id]).map((x) => findChosen(x, on));
    const o = {
      id,
      demo,
      guest: !demo && v.guest,
      qty: 1,
      strength: 1,
      chosen,
      gin: true,
      cog: false,
      pair: pairs.findIndex((g) => g.every((n) => on.has(n))),
    };
    go('order', o);
  }
  const strengths = ['Light', 'Standard', 'Strong'];
  function pour(str, strength) {
    if (!str || strength === 1) return str;
    const m = str.match(/^(\d+(?:\.\d+)?)?([¼½¾⅛])? oz\.?$/);
    return m
      ? (Number(m[1] || 0) + ({ '¼': 0.25, '½': 0.5, '¾': 0.75, '⅛': 0.125 }[m[2]] || 0)) *
          (strength === 0 ? 0.75 : 1.25) +
          ' oz'
      : str;
  }
  function orderData() {
    if (v.wine != null) {
      let w = data.wines[v.wine];
      return {
        name: w.name,
        sub: w.note || '',
        ok: S.wines.has(v.wine),
        text: w.note ? [w.note] : [],
        steps: [],
        glass: 'wine',
        strength: false,
      };
    }
    const d = drink(v.id),
      on = v.demo ? testStock(v.gin, v.cog) : S.stock;
    const l = d.house ? [] : lines(d, v.demo ? {} : S.versions[d.id]);
    const miss = v.chosen.findIndex((x) => !on.has(x)),
      alt = miss < 0 ? null : l[miss]?.pick.find((n) => on.has(n));
    const strength = d.house
      ? d.ingredients[0].startsWith('2 oz ')
      : l.some((x) => x.spirit && pour(x.amount, 0) !== x.amount);
    const text = d.house
      ? d.ingredients.map((x, i) =>
          (i ? x : x.replace(/^2 oz /, ['1.5 oz ', '2 oz ', '2.5 oz '][v.strength]))
            .replace('spirit (your choice)', pairs[v.pair]?.[0])
            .replace('citrus to match', pairs[v.pair]?.[1]),
        )
      : l.map((x, i) => {
          let n = v.chosen[i],
            amount = x.spirit ? pour(x.amount, v.strength) : x.amount;
          return [amount || '', n === x.item ? x.detail || n : n, info[n].bottle ? '· ' + info[n].bottle : '']
            .filter(Boolean)
            .join(' ');
        });
    return {
      name: dname(d),
      sub: source(d),
      text,
      steps: d.house ? d.steps : steps(d),
      ok: d.house ? ready(d) && inService(d) : miss < 0,
      miss,
      alt,
      glass: d.glass,
      serve: [d.glassLabel || d.glass, garnish(d)].filter((x) => x && x !== 'unspecified').join(' · '),
      strength,
      note: !v.demo && S.versions[d.id]?.enabled ? S.versions[d.id].note : '',
      equipment: d.house
        ? []
        : d.ingredients.filter((x) => x.equipment).map((x) => (x.amount || '') + ' ' + x.item),
    };
  }
  function orderView() {
    const o = orderData();
    return (
      small(v.demo ? 'Stock change simulation · Moneygun' : 'Preview order') +
      '<div class=flex><div class=hero>' +
      (v.wine != null ? art.wine : drinkIcon(drink(v.id))) +
      '</div><div>' +
      title(o.name) +
      (v.guest ? '' : small(o.sub)) +
      '</div></div>' +
      (v.demo
        ? note(
            '<b>Pour selected · ' +
              v.chosen[2] +
              '</b>' +
              p('House sugar, lemon and wine are ready in this test only.') +
              check('demoGin', 'Gin available', v.gin) +
              check('demoCog', 'Cognac available', v.cog),
          )
        : '') +
      (!o.ok
        ? note(
            em((v.chosen?.[o.miss] || 'Drink') + ' unavailable.') +
              (o.alt ? act('acceptPour', 'Switch to ' + o.alt, 'minor') : p('No available alternative.')),
          )
        : '') +
      (v.id === 207
        ? '<label class=label>Spirit and citrus' +
          opts(
            'pair',
            'Spirit and citrus',
            Object.fromEntries(
              pairs
                .map((x, i) => [i, x])
                .filter(([, g]) => g.every((n) => S.stock.has(n)))
                .map(([i, g]) => [i, g.join(' + ')]),
            ),
            v.pair,
          ) +
          '</label>'
        : '') +
      (o.strength
        ? tabs(strengths, v.strength, 'strength')
        : small(v.wine == null ? 'Fixed recipe · Standard pour' : '')) +
      (v.wine == null && !v.guest ? list(o.text, 'ul') : '') +
      topLine(
        '<b>Quantity</b>',
        '<div class=flex>' +
          act('minus', '−', 'minor', 'aria-label="Decrease quantity" ' + (v.qty <= 1 ? 'disabled' : '')) +
          '<span class=num>' +
          v.qty +
          '</span>' +
          act('plus', '+', 'minor', 'aria-label="Increase quantity" ' + (v.qty >= 6 ? 'disabled' : '')) +
          '</div>',
      ) +
      act('orderNow', 'Send preview order', 'primary', o.ok ? '' : 'disabled')
    );
  }
  function ticketView() {
    const z = S.tickets[v.id];
    return (
      small('Preview ticket · ' + (v.id + 1)) +
      title(z.name) +
      p(z.sub) +
      note(
        em(z.qty + ' × ' + (z.strength ? strengths[z.weight] : 'Standard')) +
          small('Amounts per recipe · Saved at order time'),
      ) +
      list([...z.text, ...(z.equipment || [])], 'ul') +
      (z.serve ? p(z.serve) : '') +
      (z.note ? p(e(z.note)) : '') +
      list(z.steps) +
      act('back', 'Back', 'primary')
    );
  }

  const brand =
    '<div class=brand>' + logo(28) + '<span class=logo>daizu</span><span class=jp>大豆</span></div>';
  function pageContent() {
    const k = v.page,
      d = drink(v.id);
    switch (k) {
      case 'rotation':
        return rotation();
      case 'rules':
        return rules();
      case 'bulk':
        return bulk();
      case 'decisions':
        return decisions();
      case 'groups':
        return groupsView();
      case 'compare':
        return compareView();
      case 'archive':
        return archive();
      case 'draft':
        return draft();
      case 'saved': {
        let a = S.drafts[v.id];
        return title(e(a.name)) + p(e(a.ref)) + p(e(a.text)) + small('Saved source · Draft');
      }
      case 'coffee':
        return coffeeView(data.cafe[v.id]);
      case 'cafeSyrup': {
        let x = data.cafeSyrups[v.id];
        return (
          title(pretty(x.label) + ' syrup') +
          small('Café · ' + (x.seasonal ? 'Seasonal' : 'House')) +
          p('This café flavor has its own batch log. Its formula hasn’t been matched to a book recipe.') +
          row('cafePrep', 'Browse shared preparations')
        );
      }
      case 'preps':
        return prepScreen();
      case 'cab':
        return cabinetView();
      case 'fresh':
        return fresh();
      case 'filters':
        return filters();
      case 'drink':
        return detail(d);
      case 'edit':
        return versionEdit(d);
      case 'item':
      case 'batch': {
        const n = item(v.id),
          x = info[n];
        return x.houseFormula
          ? title(n) +
              small('House syrup · Bar') +
              prepExtras(x) +
              stockRow(n) +
              p(x.formula[0] || 'No measured house formula on file.') +
              row(
                'batch:' + idx('Meehan’s ' + (n === 'Demerara syrup' ? n : n.toLowerCase())),
                'See Meehan’s formula',
                'Different batch',
              ) +
              h('used in') +
              (uses[n] || []).map((y) => drinkRow(y)).join('')
          : itemView(n);
      }
      case 'plan':
        return planView();
      case 'cart':
        return cartView();
      case 'dashi':
        return dashi();
      case 'night':
        return tonight();
      case 'choose':
        return choose();
      case 'more':
        return more();
      case 'board':
        return boardFrame();
      case 'order':
        return orderView();
      case 'confirmation': {
        const x = S.tickets[v.id];
        return (
          title('order received') +
          p(x.qty + ' × ' + e(x.name)) +
          small('Preview only. No order was sent to Daizu.') +
          act('back', 'Back to menu', 'primary')
        );
      }
      case 'ticket':
        return ticketView();
      case 'tickets':
        return (
          title('preview tickets') +
          row('demo', 'Test the pour', 'Stock change simulation') +
          (S.tickets
            .map((x, i) => row('ticket:' + i, x.name, x.qty + ' × ' + x.sub))
            .reverse()
            .join('') || p('No preview orders yet.'))
        );
      case 'wines':
        return (
          title('wine service') +
          p('These switches affect the board. Cocktail inventory stays separate.') +
          data.wines.map((w, i) => check('wine:' + i, w.name, S.wines.has(i), w.note)).join('')
        );
      default:
        return more();
    }
  }
  function clearMsg() {
    clearTimeout(toastID);
    toast.innerHTML = '';
    undo = null;
  }
  function msg(text, restore) {
    clearMsg();
    undo = restore;
    toast.innerHTML =
      '<span>' + e(text) + '</span>' + act(restore ? 'undo' : 'close', restore ? 'Undo' : 'Done');
    toastID = setTimeout(clearMsg, 8000);
  }
  function render(pos = 0, target = '', folds = []) {
    renderer?.clear();
    renderer = null;

    const board = v.page === 'board';
    dev.classList.toggle('boardMode', board);
    dev.classList.toggle('dark', false);
    const visitor = v.guest && !board;
    $('header').innerHTML = board
      ? ''
      : brand +
        (v.page === 'more'
          ? act('cab:0', 'Secret menu', 'back')
          : act('back', stack.length ? '← back' : '← more', 'back'));
    $('nav').innerHTML =
      board || visitor
        ? ''
        : ['queue', 'order', 'beans', 'more']
            .map((t) =>
              act(
                t === 'more' ? 'more' : 'tab:' + t,
                tabArt[t] + t + (t === 'queue' ? '<i hidden></i>' : ''),
                '',
                t === 'more' ? 'aria-current="page"' : '',
              ),
            )
            .join('');
    updateBadge();
    el.innerHTML = pageContent();
    if (board) drawBoard();
    for (let [i, a] of [...el.querySelectorAll('details')].entries()) if (folds.includes(i)) a.open = true;
    el.scrollTop = pos;
    if (target) {
      const dest = el.querySelector(target);
      (dest || el).focus({ preventScroll: true });
    }
  }
  function remember() {
    let a = root.activeElement;
    return {
      state: v,
      pos: el.scrollTop,
      target: a?.dataset.do
        ? '[data-do="' + a.dataset.do + '"]'
        : a?.dataset.field
          ? '[data-field="' + a.dataset.field + '"]'
          : a?.id === 'find'
            ? '#find'
            : '',
      folds: [...el.querySelectorAll('details')].map((d, i) => (d.open ? i : -1)),
    };
  }
  function rerender() {
    let r = remember();
    render(r.pos, r.target, r.folds);
  }
  function go(page, args = {}) {
    clearMsg();
    stack.push(remember());
    v = { page, ...args };
    render();
    el.focus({ preventScroll: true });
  }
  function back() {
    clearMsg();
    let r = stack.pop();
    if (!r) {
      leave();
      return;
    }
    v = r.state;
    if (v.page === 'compare')
      for (let a of families[v.id][1]) {
        const now = inComparison(drink(a));
        if (v.before.includes(a) !== now) {
          if (v.selected.includes(a) !== now) flip(v.selected, a);
          flip(v.before, a);
        }
      }
    render(r.pos, r.target, r.folds);
  }
  function mutate(fn, message) {
    const old = structuredClone(S);
    fn();
    rebuild();
    rerender();
    if (message)
      msg(message, () => {
        S = old;
        rebuild();
        rerender();
      });
  }
  function toggle(set, a) {
    set.has(a) ? set.delete(a) : set.add(a);
  }
  function flip(list, a) {
    const i = list.indexOf(a);
    if (i < 0) list.push(a);
    else list.splice(i, 1);
  }
  function changePlan(x) {
    Object.assign(S.plan, { off: [] }, x);
    rerender();
  }
  function compare(id) {
    const before = families[id][1].filter((i) => inComparison(drink(i)));
    go('compare', { id, before, selected: [...before] });
  }
  function run(code) {
    if (code !== 'undo') clearMsg();
    const [k, x] = code.split(':'),
      id = +x,
      d = drink(id),
      n = allStock[id]?.name;
    switch (k) {
      case 'back':
        back();
        break;
      case 'close':
        clearMsg();
        break;
      case 'undo': {
        const restore = undo;
        clearMsg();
        restore?.();
        break;
      }
      case 'more':
        if (v.page === 'more') leave();
        else {
          stack = [];
          v = { page: 'more' };
          render();
          el.focus({ preventScroll: true });
        }
        break;
      case 'tab':
        navigate(x);
        break;
      case 'demo':
        startOrder(1, true);
        break;
      case 'compare':
        compare(id || 0);
        break;
      case 'highlight':
        $('#recap').focus();
        $('#recap').select();
        break;
      case 'selectVer':
        flip(v.selected, id);
        rerender();
        break;
      case 'applyGroup': {
        const selected = [...v.selected],
          i = v.id,
          old = structuredClone(S);
        for (const a of families[i][1]) {
          if (drink(a).house) continue;
          if (selected.includes(a)) S.aside.delete(a);
          else {
            S.aside.add(a);
            S.keep.delete(a);
          }
        }
        S.votes[i] = true;
        rebuild();
        back();
        msg('Reviewed · Archive unchanged', () => {
          S = old;
          rebuild();
          rerender();
        });
        break;
      }
      case 'draft':
        go('draft', { kind: 1, src: 'tiktok' });
        break;
      case 'saveDraft':
        if (!v.name?.trim()) {
          msg('Enter a recipe name');
          $('#dname').focus();
          break;
        }
        S.drafts.push({
          name: v.name,
          kind: Number(v.kind),
          src: v.src,
          ref: v.ref || '',
          text: v.text || '',
        });
        back();
        S.q.archive = '';
        S.categories.archive = '';
        if (v.page !== 'archive') go('archive');
        else {
          v.tab = 0;
          render();
        }
        msg('Draft saved');
        break;
      case 'ptab':
      case 'arcTab':
      case 'rot':
      case 'chooseTab':
        v.tab = id;
        render();
        break;
      case 'cab':
        if (v.page === 'cab') {
          v.tab = id;
          render();
        } else go('cab', { tab: id });
        break;
      case 'cafePrep':
        go('preps', { tab: 2 });
        break;
      case 'clear':
        S.q.drinks = S.base = S.status = S.source = '';
        v.page === 'filters' ? back() : render();
        break;
      case 'rank':
        S.rank = id;
        rerender();
        break;
      case 'reach':
      case 'wait':
        S.rule[k] = !S.rule[k];
        rebuild();
        rerender();
        break;
      case 'unkeep':
        mutate(() => S.keep.clear(), 'Keep decisions cleared');
        break;
      case 'away':
      case 'keep':
      case 'unpinKeep':
      case 'restore':
        mutate(
          () => {
            S.aside.delete(id);
            S.keep.delete(id);
            if (k === 'away') S.aside.add(id);
            if (k === 'keep') S.keep.add(id);
          },
          dname(d) +
            (k === 'away'
              ? ' set aside'
              : k === 'keep'
                ? ' kept'
                : k === 'restore'
                  ? ' restored'
                  : ' eligible for review'),
        );
        break;
      case 'confirmBulk': {
        const old = structuredClone(S),
          r = review();
        r.forEach((a) => S.aside.add(a.id));
        rebuild();
        back();
        msg(r.length + ' set aside', () => {
          S = old;
          rebuild();
          rerender();
        });
        break;
      }
      case 'stock':
        mutate(() => toggle(S.stock, n), n + (S.stock.has(n) ? ' removed' : ' stocked'));
        break;
      case 'accept':
        mutate(() => {
          let a = v.id + '-' + id;
          S.confirm[a] = !S.confirm[a];
        }, 'Recipe match updated');
        break;
      case 'wine':
        mutate(() => toggle(S.wines, id), 'Wine service updated');
        break;
      case 'service':
        mutate(() => toggle(S.disabled, id), 'House menu updated');
        break;
      case 'edit':
        go('edit', { id, ...S.versions[id] });
        break;
      case 'omit':
        v.omit = !v.omit;
        rerender();
        break;
      case 'saveVersion':
        if (!v.omit && !v.note?.trim() && !v.pick) {
          msg('Choose a change or enter a note');
          break;
        }
        S.versions[v.id] = { enabled: true, note: v.note || '', pick: v.pick || '', omit: !!v.omit };
        rebuild();
        back();
        msg('Using your version');
        break;
      case 'version':
        S.versions[v.id].enabled = !!id;
        rebuild();
        rerender();
        break;
      case 'scope':
        changePlan({ scope: id });
        break;
      case 'freshOnly':
        changePlan({ fresh: !!id });
        break;
      case 'limit':
        changePlan({ cap: id ? 8 : 5 });
        break;
      case 'empty':
        changePlan({ empty: !S.plan.empty });
        break;
      case 'skip':
        changePlan({ skip: uniq([...S.plan.skip, n]) });
        msg('Skipping ' + n, () => changePlan({ skip: S.plan.skip.filter((m) => m !== n) }));
        break;
      case 'unskip':
        changePlan({ skip: [] });
        break;
      case 'off':
        flip(v.page === 'plan' ? S.plan.off : v.off, n);
        rerender();
        break;
      case 'cartDrink':
      case 'cartNight':
      case 'cartItem':
      case 'cartBatch':
        go('cart', {
          id,
          night: k === 'cartNight',
          single: k === 'cartItem' ? n : null,
          prep: k === 'cartBatch' ? n : null,
          picks: {},
          off: [],
        });
        break;
      case 'dashi':
        go('dashi', { select: [] });
        refreshList();
        break;
      case 'send': {
        const names = pendingSend(
          v.page === 'plan' ? planData().selected : basketForView().items.filter((n) => !v.off.includes(n)),
        );
        send(names);
        break;
      }
      case 'received':
        flip(v.select, n);
        rerender();
        break;
      case 'unlist':
        receive('unlist', [n]);
        break;
      case 'allReceived':
        v.select = [...S.listed].every((a) => v.select.includes(a)) ? [] : [...S.listed];
        rerender();
        break;
      case 'receive':
        receive(
          'receive',
          v.select.filter((a) => S.listed.has(a)),
        );
        break;
      case 'choose':
        S.q.choose = '';
        go('choose');
        break;
      case 'add':
        if (S.night.length >= 2 || S.night.includes(id)) break;
        S.night.push(id);
        if (v.page === 'choose') back();
        else go('night');
        break;
      case 'remove':
        mutate(() => {
          S.night = S.night.filter((i) => i !== id);
          S.live = S.live.filter((i) => i !== id);
        }, 'Removed from tonight');
        break;
      case 'publish':
        if (S.night.every((i) => ready(drink(i)))) {
          S.live = [...S.night];
          go('board', { guest: true, mo: null, path: [] });
        }
        break;
      case 'clearNight':
      case 'end':
        mutate(() => {
          S.live = [];
          S.night = [];
        }, 'Regular menu restored');
        break;
      case 'guest':
      case 'board':
        go('board', { guest: k === 'guest', mo: null, path: [] });
        break;
      case 'swapGuest':
        v.guest = !v.guest;
        render();
        break;
      case 'wineList':
        v.path = [null];
        v.mo = newMenu('wine');
        drawBoard();
        break;
      case 'pet':
        if (v.guest || v.mo) break;
        if (Date.now() - petTime > 1200) taps = 0;
        petTime = Date.now();
        if (++taps === 3) {
          taps = 0;
          v.path = [null];
          v.mo = newMenu(null);
          drawBoard();
        }
        break;
      case 'strength':
        v.strength = id;
        rerender();
        break;
      case 'plus':
      case 'minus':
        v.qty += k === 'plus' ? 1 : -1;
        rerender();
        break;
      case 'demoGin':
        v.gin = !v.gin;
        rerender();
        break;
      case 'demoCog':
        v.cog = !v.cog;
        rerender();
        break;
      case 'acceptPour': {
        const o = orderData();
        if (o.alt) v.chosen[o.miss] = o.alt;
        rerender();
        break;
      }
      case 'orderNow': {
        const o = orderData();
        if (!o.ok) break;
        const z = S.tickets.push(structuredClone({ ...o, qty: v.qty, weight: v.strength })) - 1;
        v = { page: v.guest ? 'confirmation' : 'ticket', id: z };
        render();
        break;
      }
      default:
        go(k, { id });
    }
  }
  listen('click', (event) => {
    let b = event.target.closest('button');
    if (!b || b.disabled || b.closest('.portal')) return;
    if (b.dataset.do === 'reload') {
      b.disabled = true;
      reload(opened ? entry : '');
      return;
    }
    if (b.dataset.do === 'retry') {
      b.disabled = true;
      retry?.();
      return;
    }
    if (busy) return;
    if (!opened) {
      enter(b.dataset.do);
      return;
    }
    if (b.dataset.do) run(b.dataset.do);
    else if (b.dataset.act) boardAction(b.dataset.act, b.dataset.v, b.dataset.drink);
    persist();
  });
  listen('keydown', (a) => {
    if (a.key === 'Escape') {
      if (!opened || busy) return;
      if (v.page === 'board' && v.mo) boardAction('mback');
      else back();
    }
  });
  listen('input', (a) => {
    const b = a.target;
    if (b.dataset.query) {
      S.q[b.dataset.query] = b.value;
      const pos = b.selectionStart,
        scroll = el.scrollTop;
      const parent = b.parentNode;
      const holder = document.createElement('div');
      holder.innerHTML = pageContent();
      const clipped = holder.querySelector('.search');
      if (!clipped) return;
      while (parent.nextSibling) parent.nextSibling.remove();
      while (clipped.nextSibling) el.appendChild(clipped.nextSibling);
      el.scrollTop = Math.min(scroll, parent.offsetTop);
      b.setSelectionRange(pos, pos);
    } else if (b.id === 'maker') v.note = b.value;
    else if (b.id === 'dname') v.name = b.value;
    else if (b.id === 'dref') v.ref = b.value;
    else if (b.id === 'dtext') v.text = b.value;
  });
  listen('change', (a) => {
    const k = a.target.dataset.field,
      x = a.target.value;
    if (!k || busy) return;
    if (['single', 'batch'].includes(k)) S.rule[k] = +x;
    else if (['stock', 'shop', 'archive'].includes(k)) S.categories[k] = x;
    else if (['base', 'status', 'source'].includes(k)) S[k] = x;
    else if (k === 'share') S.scope[v.id] = +x;
    else if (k === 'pick' || k === 'src' || k === 'kind') v[k] = x;
    else if (k === 'pair') v.pair = +x;
    else if (k.startsWith('swap')) v.picks[cartForView().groups[+k.slice(4)].join('|')] = x;
    rebuild();
    rerender();
    persist();
  });

  // Local actions render synchronously. Snapshot each edit before allowing another
  // input so a later Undo cannot mutate an earlier request while it is in flight.
  let retry,
    last = JSON.stringify(serialize(S)),
    savedScroll = 0;
  const store = session(snapshot, (error) => {
    if (disposed) return;
    clearMsg();
    busy = true;
    renderer?.clear();
    // Do not leave an unconfirmed publish or stock change on screen as successful.
    el.replaceChildren();
    el.inert = true;
    $('header').inert = true;
    $('nav').inert = true;
    toast.setAttribute('role', 'alert');
    toast.innerHTML =
      '<span>' +
      (error.status === 409
        ? 'The library changed elsewhere. Reload before trying again.'
        : 'Couldn’t confirm your changes. Reload and try again.') +
      '</span>' +
      act('reload', 'Reload');
    toast.querySelector('button').focus();
  });
  function persist() {
    if (busy || disposed) return;
    const state = serialize(S),
      next = JSON.stringify(state);
    if (last === next) return;
    last = next;
    store.write(state);
  }
  function updateBadge(value = badge) {
    badge = value;
    const counter = $('nav i');
    if (counter) {
      counter.hidden = !value;
      counter.textContent = value ? String(value) : '';
    }
  }
  function setListed(names) {
    S.listed = new Set(names.filter((n) => Object.hasOwn(info, n)));
    if (v.select) v.select = v.select.filter((n) => S.listed.has(n));
  }
  function refreshList() {
    const page = v;
    store.enqueue(async () => {
      try {
        const r = await cabinet();
        if (disposed || page !== v || busy) return;
        clearMsg();
        setListed(r.listed);
        rerender();
      } catch {
        if (!disposed && page === v && !busy) retryMessage('Couldn’t refresh Dashi.', refreshList);
      }
    });
  }
  function retryMessage(message, fn) {
    clearMsg();
    retry = fn;
    toast.innerHTML = '<span>' + e(message) + '</span>' + act('retry', 'Try again');
  }
  function idsFor(names) {
    return names.map((name) => Number(info[name].dbId));
  }
  function shopping(job) {
    busy = true;
    dev.setAttribute('aria-busy', 'true');
    el.inert = true;
    clearMsg();
    store.enqueue(async (save) => {
      await job(save);
      if (disposed) return;
      busy = false;
      dev.removeAttribute('aria-busy');
      el.inert = false;
    });
  }
  function send(names) {
    const batch = names.slice(0, 8);
    if (!batch.length) return;
    shopping(async () => {
      let r;
      try {
        r = await cabinet(idsFor(batch));
      } catch (error) {
        if (error.status === 409) throw error;
        retryMessage('Couldn’t send. Choices kept.', () => send(names));
        return;
      }
      if (disposed) return;
      setListed(r.listed);
      go('dashi', {
        sent: r.added.filter((n) => Object.hasOwn(info, n)),
        rest: pendingSend(names).length,
        select: [],
      });
    });
  }
  function receive(action, names) {
    if (!names.length) return;
    const before = structuredClone(S);
    shopping(async () => {
      const { listed, undo: receipt } = await receiveItems(action, names);
      if (disposed) return;
      setListed(listed);
      if (action === 'receive') {
        v.select = [];
        v.sent = null;
        for (const name of names) {
          S.stock.add(name);
          S.received.push(name);
        }
        // Receive already changed inventory on the server.
        store.received(names);
        last = JSON.stringify(serialize(S));
      }
      rebuild();
      rerender();
      msg(action === 'receive' ? names.length + ' received' : 'Removed from Dashi', () => {
        shopping(async (save) => {
          const old = serialize(before);
          if (last !== JSON.stringify(old)) await save(old);
          const { listed: restored } = await receiveItems('restore', [], receipt);
          if (disposed) return;
          S = before;
          setListed(restored);
          last = JSON.stringify(old);
          rebuild();
          rerender();
        });
      });
    });
  }

  function enter(code) {
    entry = code;
    savedScroll = window.scrollY;
    opened = true;
    root.host.toggleAttribute('data-open', true);
    show(true);
    if (code === 'compare:0') {
      v = { page: 'groups' };
      render();
      compare(0);
    } else if (code === 'more') render();
    else {
      run(code);
      if (code !== 'draft') {
        stack = [];
        if (v.page !== 'board') $('header [data-do=back]').textContent = '← more';
      }
    }
    el.focus({ preventScroll: true });
  }
  function leave() {
    // Let the service view refresh only after this session's pending edits settle.
    busy = true;
    store.enqueue(() => {
      if (!disposed) {
        busy = false;
        closeView();
      }
    });
  }
  function closeView() {
    clearMsg();
    stack = [];
    opened = false;
    root.host.toggleAttribute('data-open', false);
    v = { page: 'more' };
    render();
    show(false);
    requestAnimationFrame(() => {
      if (disposed || opened) return;
      window.scrollTo(0, savedScroll);
      el.querySelector('[data-do="' + CSS.escape(entry) + '"]')?.focus({ preventScroll: true });
    });
  }
  function navigate(tab) {
    // Do not lose errors by unmounting while the last edit is being confirmed.
    busy = true;
    store.enqueue(() => {
      if (!disposed) exitTab(tab);
    });
  }
  rebuild();
  if (initial) enter(initial);
  else render();
  if (snapshot.shoppingUnavailable && v.page !== 'dashi') retryMessage('Couldn’t load Dashi.', refreshList);
  return {
    updateBadge,
    destroy() {
      disposed = true;
      controller.abort();
      clearMsg();
      renderer?.clear();
      root.host.removeAttribute('data-open');
      root.replaceChildren();
    },
  };
}
