import { FLAP_CHARS as FLAP, FLAP_INTERVAL, flapCycles, flapDelay, randomFlap } from '@/lib/flap';
import { pressInk, calm } from './ink';
import { hardware } from './fall';

const SPIRIT_AX = [
  ['whiskey', 'WHISKEY'],
  ['gin', 'GIN'],
  ['rum', 'RUM'],
  ['agave', 'AGAVE'],
  ['vodka', 'VODKA'],
  ['brandy', 'BRANDY'],
  ['low', 'BITTER & LOW'],
  ['none', 'NO BOOZE'],
];
const TASTE_AX = [
  ['strong', 'STRONG'],
  ['sour', 'SOUR'],
  ['bitter', 'BITTER'],
  ['tall', 'TALL & FIZZY'],
  ['rich', 'SWEET & RICH'],
  ['hot', 'HOT'],
];
const TEMP_AX = [
  ['hot', 'HOT'],
  ['iced', 'ICED'],
];
const STYLE_AX = [
  ['straight', 'JUST COFFEE'],
  ['milk', 'WITH MILK'],
  ['sweet', 'SWEET'],
  ['fizzy', 'FIZZY'],
  ['dessert', 'DESSERT'],
];
const AXES = { spirit: SPIRIT_AX, taste: TASTE_AX, temp: TEMP_AX, style: STYLE_AX };
export const validSelection = (pair) =>
  Array.isArray(pair) && Object.hasOwn(AXES, pair[0]) && AXES[pair[0]].some(([v]) => v === pair[1]);
export const match = (d, axis, v) =>
  axis === 'spirit'
    ? d.base === v
    : axis === 'taste'
      ? d.tastes.includes(v)
      : axis === 'temp'
        ? d.temp === v || d.temp === 'both'
        : d.style === v;
const axLabel = (axis, v) => AXES[axis].find((x) => x[0] === v)[1];
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const padArr = (str, w) => {
  const a = Array.from(str).slice(0, w);
  while (a.length < w) a.push(' ');
  return a;
};
const center = (text, w) => {
  const a = Array.from(text.trim());
  const total = Math.max(0, w - a.length),
    left = Math.floor(total / 2);
  return ' '.repeat(left) + a.join('') + ' '.repeat(total - left);
};
function turnLeaf(tile, from, to, delay, oldInk) {
  const base = tile.firstChild;
  base.textContent = to;
  if (to === from || calm() || !tile.animate) return;
  const make = (side, letter) => {
    const face = document.createElement('div'),
      ink = document.createElement('span');
    face.className = 'leaf ' + side;
    face.setAttribute('aria-hidden', 'true');
    ink.textContent = letter;
    face.append(ink);
    tile.append(face);
    return face;
  };
  const upper = make('upper', from),
    lower = make('lower', from),
    landing = make('lower', to);
  if (oldInk != null) for (const leaf of [upper, lower]) leaf.dataset.ink = oldInk;
  const pitch = (a) => 'perspective(110px) rotateX(' + a + 'deg)';
  upper.animate([{ transform: pitch(0) }, { transform: pitch(-90) }], {
    delay,
    duration: 94,
    easing: 'ease-in',
    fill: 'both',
  });
  const last = landing.animate(
    [
      { transform: pitch(90) },
      { transform: pitch(0), offset: 0.78 },
      { transform: pitch(9), offset: 0.9 },
      { transform: pitch(0) },
    ],
    { delay: delay + 94, duration: 135, easing: 'ease-out', fill: 'both' },
  );
  last.onfinish = () => {
    upper.remove();
    lower.remove();
    landing.remove();
  };
}
const servingKind = (k) => k === 'beer' || k === 'wine';
// Both passes of the household opening start with a blank board, including
// spaces and prices. One clock keeps the original FlapTile timing on busy phones.
function rollBoard(board, start) {
  const tiles = Array.from(board.querySelectorAll('.tile'), (tile) => ({
    face: tile.firstElementChild,
    goal: tile.dataset.c,
    delay: Number(tile.dataset.d),
    cycles: flapCycles(),
    last: -1,
  }));
  let frame;
  function tick(now) {
    let pending = false;
    for (const t of tiles) {
      if (t.last === t.cycles) continue;
      const turn = Math.min(t.cycles, Math.floor((now - start - t.delay) / FLAP_INTERVAL));
      if (turn !== t.last && turn >= 0) {
        t.last = turn;
        t.face.textContent = turn === t.cycles ? t.goal : randomFlap();
        if (turn === t.cycles && t.goal === '·') t.face.classList.add('leader');
      }
      if (turn < t.cycles) pending = true;
    }
    if (pending) frame = requestAnimationFrame(tick);
  }
  tick(performance.now());
  return () => cancelAnimationFrame(frame);
}

export function makeBoard(host) {
  let previous = {},
    timers = [],
    priorPalette;
  let opening, stopRoll;
  function settle(board) {
    board.querySelectorAll('.leaf').forEach((face) => face.remove());
    board.querySelectorAll('[data-c]').forEach((t) => (t.firstChild.textContent = t.dataset.c));
    pressInk(board);
  }
  function clear() {
    stopRoll?.();
    stopRoll = undefined;
    timers.forEach(clearTimeout);
    timers = [];
  }
  function draw({ mode, more: mo, lang, visitor, items, recipes, pours, tablet }) {
    mo = mo ? { ...mo } : null;
    const W = tablet ? 20 : 16;
    const available = (kind) => pours.filter((p) => p.kind === kind && p.qty);
    const useTall = () => !mo?.by;
    const seen = {};
    const dots = (n, p) => {
      const sp = W - n.length - p.length;
      if (sp <= 1) return (n + ' ' + p).slice(0, W);
      if (sp === 2) return n + ' ' + p;
      return n + ' ' + '·'.repeat(sp - 2) + ' ' + p;
    };
    function flapRow(ph, key, text, width, startDelay, jp, brassFrom) {
      const chars = padArr(text, width),
        joined = chars.join('');
      const still = !rolling && previous[key] === joined;
      seen[key] = joined;
      return (
        `<div class="frow">` +
        chars
          .map((c, i) => {
            const st = brassFrom != null && i >= brassFrom ? ' style="color:var(--brass)"' : '';
            return still
              ? `<div class="tile${jp ? ' jp' : ''}"${st}><span>${esc(c)}</span></div>`
              : `<div class="tile${jp ? ' jp' : ''}"${st} data-c="${esc(c)}" data-d="${flapDelay(startDelay, i)}"><span> </span></div>`;
          })
          .join('') +
        `</div>`
      );
    }
    function firstChoices(cocktails) {
      const rows = [];
      const put = (label, mark, v, act = 'mby') =>
        rows.push({ text: ' ' + mark + ' ' + label, act, v, aria: label.toLowerCase() });
      if (cocktails) {
        rows.push({ text: center('BROWSE ALL', W), act: 'mby', v: 'list', aria: 'browse all' });
        put('BY SPIRIT', '⚿', 'spirit');
        put('BY TASTE', '◒', 'taste');
      }
      if (cocktails) put('SURPRISE ME', '⚄', '', 'msurprise');
      if (!rows.length) rows.push({ text: center('NONE RIGHT NOW', W) });
      return { head: 'SECRET MENU', kind: 'ask', rows };
    }
    function bottleView(mo) {
      const list = available(mo.by);
      const pages = list.length > 8 ? Math.ceil(list.length / 7) : 1;
      mo.page = Math.min(mo.page, pages - 1);
      const shown = pages > 1 ? list.slice(7 * mo.page, 7 * mo.page + 7) : list;
      const rows = shown.map((p) => ({
        text: ' ' + p.board_name,
        act: 'pourDrink',
        v: String(p.id),
        aria: (p.kind === 'wine' && p.board_name !== p.name.toUpperCase()
          ? p.board_name + ', ' + p.name
          : p.name).toLowerCase(),
      }));
      if (pages > 1)
        rows.push({ text: dots('MORE', mo.page + 1 + '/' + pages), act: 'shelfPage', aria: 'more drinks' });
      if (!rows.length) rows.push({ text: center('ALL OUT', W) });
      return { head: mo.by.toUpperCase(), kind: 'list', rows };
    }
    const LIMIT = 8;
    function moreList(mo) {
      return recipes.filter((d) => mo.sel.every(([a, v]) => match(d, a, v)));
    }
    function moreAxes(mo) {
      return mo.side === 'cafe'
        ? ['temp', 'style']
        : mo.by === 'taste'
          ? ['taste', 'spirit']
          : ['spirit', 'taste'];
    }
    /* What the board shows now: {head, rows:[{text,act,v,brass}], kind} */
    function moreView(mo) {
      if (servingKind(mo.by)) return bottleView(mo);
      const list = moreList(mo),
        axes = moreAxes(mo);
      const ask = (axis, withAll) => {
        const rows = AXES[axis]
          .map(([v, label]) => ({ label, v, n: list.filter((d) => match(d, axis, v)).length }))
          .filter((r) => r.n > 0)
          .map((r) =>
            axis === 'spirit'
              ? { text: ' ' + r.label, act: 'mx', v: axis + ':' + r.v, aria: r.label.toLowerCase() }
              : {
                  text: dots(r.label, String(r.n)),
                  act: 'mx',
                  v: axis + ':' + r.v,
                  brass: W - String(r.n).length,
                  aria: `${r.label.toLowerCase()}, ${r.n} drink${r.n === 1 ? '' : 's'}`,
                },
          );
        if (withAll && axis === 'spirit')
          rows.push({ text: ' ALL OF THEM', act: 'mall', aria: 'all of them' });
        else if (withAll)
          rows.push({
            text: dots('ALL OF THEM', String(list.length)),
            act: 'mall',
            brass: W - String(list.length).length,
            aria: 'all of them',
          });
        return rows;
      };
      const selHead = () => {
        const l = mo.sel.map(([a, v]) => axLabel(a, v));
        const j = l.join(' · ');
        return j.length <= W ? j : l[l.length - 1];
      };
      if (mo.side === 'bar' && !mo.by) return firstChoices(list.length);
      if (mo.sel.length === 0) {
        const rows = ask(axes[0]);
        if (mo.side === 'cafe' && rows.length)
          rows.push({ text: ' SURPRISE ME', act: 'msurprise', aria: 'surprise me' });
        return {
          head: mo.side === 'cafe' ? 'MORE COFFEE' : mo.by === 'spirit' ? 'BY SPIRIT' : 'BY TASTE',
          kind: 'ask',
          rows: rows.length ? rows : [{ text: center('NONE RIGHT NOW', W) }],
        };
      }
      if (mo.sel.length === 1 && list.length > LIMIT && !mo.all)
        return { head: selHead(), kind: 'ask', rows: ask(axes[1], true) };
      if (!list.length)
        return { head: selHead(), kind: 'list', rows: [{ text: center('NONE RIGHT NOW', W) }] };
      let shown = list,
        pages = 1;
      if (list.length > LIMIT) {
        pages = Math.ceil(list.length / 7);
        mo.page = Math.min(mo.page, pages - 1);
        shown = list.slice(mo.page * 7, mo.page * 7 + 7);
      } else mo.page = 0;
      const rows = shown.map((d) => ({
        text: ' ' + d.board_name,
        act: 'pickx',
        v: String(d.id),
        aria: d.name.toLowerCase(),
      }));
      if (pages > 1) {
        const p = `${mo.page + 1}/${pages}`;
        rows.push({ text: dots('MORE', p), act: 'mpage', brass: W - p.length, aria: 'more drinks' });
      }
      return { head: selHead(), kind: 'list', rows };
    }
    function dress(board) {
      if (!board) return;
      const priv = !visitor && !mo?.directWine && mo?.side === 'bar';
      board.classList.add('instrument', priv ? 'private' : 'house');
      if (priv && !useTall()) board.classList.add('mainType');
      board.insertAdjacentHTML(
        'afterbegin',
        '<div aria-hidden="true" class="casework">' + '<i class="screw"></i>'.repeat(4) + '</div>',
      );
      for (const tile of board.querySelectorAll('.tile')) {
        tile.insertAdjacentHTML('beforeend', '<i class="pivot" aria-hidden="true"></i>');
        if (!rolling && (!priv || !useTall()) && (tile.dataset.c || tile.firstChild.textContent) === '·')
          tile.firstChild.classList.add('leader');
        if (tile.style.color) tile.setAttribute('data-count', '');
      }
      pressInk(board);
    }
    const m = mode,
      jp = lang === 'jp' && !mo;
    const old = host.querySelector('.board');
    const secret = !!mo && !mo.directWine && !visitor;
    const palette = 'pal-' + mode + (secret ? '2' : '');
    const back = !!priorPalette?.endsWith('2');
    const release = old && !visitor && priorPalette.replace(/2$/, '') === 'pal-' + mode && secret !== back;
    // A stock refresh may replace rows mid-wave. Keep the clock running.
    // Guest browsing and the three-pet release use their own motion.
    if (visitor || mo || release || calm()) opening = undefined;
    else if (!old || palette !== priorPalette || previous.lang !== lang) opening = performance.now();
    const rolling = opening != null && performance.now() - opening < flapDelay(1100, W - 1) + 9 * FLAP_INTERVAL;
    seen.lang = lang;
    const focus = host.contains(document.activeElement);
    const paletteBefore = priorPalette;
    priorPalette = palette;
    if (release) settle(old);
    const oldHeight = old?.offsetHeight;
    clear();
    let boardHtml;
    if (mo) {
      const v = moreView(mo);
      const spaces = m === 'bar' ? 8 : Math.max(7, Math.min(8, v.rows.length));
      if (v.rows.length > 8) {
        const pages = Math.ceil(v.rows.length / 7);
        mo.page = Math.min(mo.page, pages - 1);
        v.rows = v.rows.slice(mo.page * 7, mo.page * 7 + 7).concat({
          text: dots('MORE', mo.page + 1 + '/' + pages),
          act: 'nextAxis',
          v: String(pages),
          aria: 'more drinks',
        });
      }
      const rows = Array(spaces).fill(null);
      const first = Math.max(0, Math.floor((spaces - v.rows.length) / 2));
      if (m === 'bar' && !mo.by) {
        const layout = [[], [3], [2, 5], [1, 3, 6], [1, 4, 5, 6], [0, 1, 3, 4, 6]][v.rows.length];
        v.rows.forEach((row, i) => (rows[layout[i]] = row));
      } else v.rows.forEach((row, i) => (rows[first + i] = row));
      boardHtml =
        `<div class="bhead">${flapRow('dez', 'head', center(v.head, W), W, 0)}</div>` +
        rows
          .map((r, i) =>
            !r
              ? `<div class="drow unused" aria-hidden="true">${flapRow('dez', 'r' + i, '', W, 0)}</div>`
              : r.act
                ? `<button class="drow" data-act="${r.act}" data-v="${esc(r.v || '')}" aria-label="${esc(r.aria || '')}">${flapRow('dez', 'r' + i, r.text, W, 120 + i * 60, false, r.brass)}</button>`
                : `<div class="drow" role="status" aria-label="${esc(r.text.trim())}" style="cursor:default">${flapRow('dez', 'r' + i, r.text, W, 120 + i * 60)}</div>`,
          )
          .join('') +
        `<button class="bback" data-act="mback" aria-label="${visitor ? 'back to cocktails' : m === 'bar' && !mo.by ? 'bar menu' : 'back'}">${flapRow('dez', 'foot', center(visitor ? '← COCKTAILS' : m === 'bar' && !mo.by ? '← BAR MENU' : '← BACK', W), W, 500)}</button>`;
    } else {
      const head = m === 'cafe' ? (jp ? 'メニュー' : 'MENU') : jp ? 'カクテル' : 'COCKTAIL MENU';
      boardHtml =
        `<div class="bhead">${flapRow('dez', 'head', center(head, W), W, 0, jp)}</div>` +
        items
          .map((x, i) => {
            const text =
              m === 'cafe'
                ? jp
                  ? x.jp + ' ' + x.price
                  : dots(x.name, x.price)
                : jp
                  ? x.jp
                  : ' ' + (x.display || x.name);
            const target = x.recipeId == null ? `data-drink="${esc(x.name)}"` : `data-v="${esc(x.recipeId)}"`;
            return `<button class="drow" data-act="pick" ${target} aria-label="${esc(x.name.toLowerCase())}">${flapRow('dez', 'r' + i, text, W, 300 + i * 80, jp)}</button>`;
          })
          .join('') +
        `<div class="bfoot">${flapRow('dez', 'foot', center(jp ? 'ご注文どうぞ' : 'TAP TO ORDER', W), W, 1100, jp)}</div>`;
    }

    host.innerHTML =
      '<div class="board' + (mo && m === 'bar' && !mo.by ? ' landing' : '') + '">' + boardHtml + '</div>';
    const next = host.firstChild;
    if (mo?.side === 'bar') seen.ink = useTall() ? 'tall' : 'main';
    if (rolling) {
      stopRoll = rollBoard(next, opening);
    } else if (!release) {
      host.querySelectorAll('.frow').forEach((row, i, all) => {
        const key = i === 0 ? 'head' : i === all.length - 1 ? 'foot' : 'r' + (i - 1);
        const prior = Array.from(previous[key] || '');
        row.querySelectorAll('[data-c]').forEach((tile, j) => {
          const from = prior[j] || ' ',
            to = tile.dataset.c;
          const lag = 22 * i + 13 * j + ((j * 11 + i * 17) % 19);
          if (mo || to === from || !to.trim() || calm() || tile.classList.contains('jp')) {
            turnLeaf(tile, from, to, lag, previous.ink);
          } else {
            const at = FLAP.indexOf(to);
            const mid = at > 0 ? FLAP[at - 1] : at === 0 ? 'Z' : ' ';
            turnLeaf(tile, from, mid, lag);
            timers.push(
              setTimeout(() => {
                tile.querySelectorAll('.leaf').forEach((face) => face.remove());
                turnLeaf(tile, mid, to, 0);
              }, lag + 230),
            );
          }
        });
      });
    }
    previous = seen;
    dress(next);
    if (focus) next.querySelector('button')?.focus({ preventScroll: true });
    if (!release) return;
    settle(next);
    if (calm() || !next.animate) return;
    const mask = document.createElement('div');
    mask.className = 'portal ' + paletteBefore;
    mask.inert = true;
    mask.setAttribute('aria-hidden', 'true');
    Object.assign(mask.style, { inset: '0', height: Math.max(next.offsetHeight, oldHeight) + 'px' });
    next.after(mask);
    const out = old.cloneNode(true);
    out.style.height = oldHeight + 'px';
    hardware.play({ mask, out, next, back });
  }
  return { draw, clear };
}
