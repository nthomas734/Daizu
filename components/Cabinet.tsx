'use client';

import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cabinet } from '@/lib/cabinet';
import type { BookDrink, ServiceMenu } from '@/lib/menu';
import { Art } from './GlassIcon';
import { Logo } from './Logo';
import './cabinet.css';

type Page =
  | { screen: 'drinks' | 'stock' | 'shop' | 'plan' | 'cart' }
  | { screen: 'drink'; id: number }
  | { screen: 'item'; name: string };
type Props = {
  menu: ServiceMenu;
  busy: boolean;
  error: string;
  update: (change?: object) => Promise<ServiceMenu | undefined>;
  close: () => void;
};
const tabs = ['drinks', 'stock', 'shop'] as const;
const sections = [
  ['Fresh'],
  ['Spirits', 'Liqueurs & bitters', 'Wine & beer', 'Mixers', 'Pantry', 'House syrups', 'Essentials'],
  ['Prep'],
];
const count = (n: number, word = 'drink') => n + ' ' + word + (n === 1 ? '' : 's');
const list = (ds: BookDrink[]) => ds.map((d) => d.name).join(', ');
const arrow = (
  <span className="arrow" aria-hidden>
    ›
  </span>
);
const lowerCase = new Set([
  'Powdered sugar',
  'Egg white',
  'Vodka',
  'Añejo tequila',
  'Coffee liqueur',
  'Demerara syrup',
  'Sparkling wine',
  'Mezcal',
  'White rum',
  'Mango & passion fruit cane syrup',
]);

function switches(names: string[], current: number, onChange: (index: number) => void) {
  return (
    <div className="tabs">
      {names.map((n, i) => (
        <button key={n} aria-pressed={i === current} onClick={() => onChange(i)}>
          {n}
        </button>
      ))}
    </div>
  );
}
function dropdown(label: string, values: string[], index: number, change: (i: number) => void) {
  return (
    <select aria-label={label} value={index} onChange={(e) => change(Number(e.target.value))}>
      {values.map((name, i) => (
        <option key={name} value={i}>
          {name}
        </option>
      ))}
    </select>
  );
}
function row(action: () => void, title: string, sub: string, amount?: number) {
  return (
    <button className="row" key={title} onClick={action}>
      <span>
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {amount != null && <span className="count">{count(amount)}</span>}
      {arrow}
    </button>
  );
}
function check(action: () => void, name: string, on: boolean, sub?: string | null, disabled = false) {
  return (
    <button
      className="row"
      key={name}
      aria-pressed={on}
      aria-disabled={disabled}
      onClick={() => {
        if (!disabled) action();
      }}
    >
      <span className="check" aria-hidden>
        {on ? '✓' : ''}
      </span>
      <span>
        <b>{name}</b>
        {sub && <small>{sub}</small>}
      </span>
    </button>
  );
}

export function Cabinet({ menu, busy, error, update, close }: Props) {
  const {
    drinks,
    stock,
    ready,
    missing,
    choices,
    group,
    uses,
    rankings,
    staple,
    purchase,
    optimize,
    outcome,
  } = useMemo(() => cabinet(menu), [menu]);
  const byName = new Map(stock.map((i) => [i.name, i]));
  const batch = (name: string) => group(name) === 'Prep';
  const body = useRef<HTMLDivElement>(null);
  const history = useRef<{ page: Page; top: number; button: number }[]>([]);
  const [page, setPage] = useState<Page>({ screen: 'drinks' });
  const returnTo = useRef<{ top: number; button: number } | null>(null);
  const [section, stockSection] = useState(0);
  const [filter, category] = useState(0);
  const [toast, say] = useState<{ message: string; name: string } | null>(null);
  const [fresh, onlyFresh] = useState(false);
  const [cap, limit] = useState<5 | 8>(5);
  const [omitted, omit] = useState<string[]>([]);
  const [cart, setCart] = useState<string[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'sending' | 'retry' | 'stale'>('loading');
  const request = useRef(0);
  const selected = useMemo(
    () => (page.screen === 'plan' ? optimize(cap, fresh) : []),
    [page, cap, fresh, optimize],
  );
  const marked = selected.filter((n) => !omitted.includes(n));
  const remaining = marked.filter((n) => !cart.includes(n));
  const sending = status === 'sending';
  useLayoutEffect(() => {
    const el = body.current!;
    const pos = returnTo.current;
    el.scrollTop = pos?.top || 0;
    const target = pos ? el.querySelectorAll('button')[pos.button] : null;
    (target || el).focus({ preventScroll: true });
    returnTo.current = null;
  }, [page]);

  function go(next: Page) {
    const el = body.current!;
    history.current.push({
      page,
      top: el.scrollTop,
      button: Array.from(el.querySelectorAll('button')).findIndex((b) => b === document.activeElement),
    });
    setPage(next);
  }
  function back() {
    const last = history.current.pop();
    if (!last) return close();
    returnTo.current = last;
    setPage(last.page);
  }
  function tab(i: number) {
    history.current = [];
    setPage({ screen: tabs[i] });
  }
  const openItem = (name: string) => go({ screen: 'item', name });
  const openDrink = (id: number) => go({ screen: 'drink', id });

  async function toggle(name: string) {
    const i = byName.get(name);
    if (busy || !i) return;
    const before = menu.recipes;
    const next = await update({ op: 'stock', id: i.id, previous: i.on_hand, value: !i.on_hand });
    omit([]);
    if (!next) return;
    const diff = next.recipes.length - before.length;
    const first = next.recipes.find((d) => !before.some((x) => x.id === d.id));
    say({
      name,
      message:
        diff === 1 && first
          ? first.name + ' is ready'
          : diff > 1
            ? count(diff) + ' added'
            : diff < 0
              ? count(-diff) + ' hidden'
              : name + (i.on_hand ? ' marked out' : ' on hand'),
    });
  }
  function line(name: string, note?: string) {
    const i = byName.get(name);
    if (!i) return <p key={name}>{name} · Stock record unavailable</p>;
    return check(() => toggle(name), name, i.on_hand, note || i.bottle, busy);
  }

  // Check only matching active Dashi items. Shopping never changes stock.
  async function dashi(send = false) {
    const seq = ++request.current;
    setStatus(send ? 'sending' : 'loading');
    try {
      const res = await fetch('/api/cabinet', {
        cache: 'no-store',
        ...(send
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ids: remaining.map((n) => byName.get(n)?.id) }),
            }
          : {}),
      });
      if (seq !== request.current) return;
      if (res.status === 409) {
        setStatus('stale');
        return;
      }
      if (!res.ok) throw Error();
      const data = await res.json();
      if (seq !== request.current) return;
      if (!Array.isArray(data.listed)) throw Error();
      setCart(data.listed.filter((n: string) => !byName.get(n)?.on_hand));
      setStatus('ok');
      if (send) go({ screen: 'cart' });
    } catch {
      if (seq === request.current) setStatus('retry');
    }
  }

  function blocked(d: BookDrink) {
    if (!d.ingredients.some((i) => !i.optional)) return 'No required ingredients recorded';
    if (d.milk && ['whole', 'oat'].every((m) => menu.milks.includes(m))) return 'Milk unavailable in More';
    return '';
  }
  function drinkRow(d: BookDrink) {
    return (
      <button className="row" key={d.id} onClick={() => openDrink(d.id)}>
        <span className="g">
          <Art name={d.glass} />
        </span>
        <span>
          <b>{d.name}</b>
          <small>{d.source_bar}</small>
          {!ready(d) && (
            <em>
              {d.check_note ? 'Check the book' : [blocked(d), ...missing(d)].filter(Boolean).join(' · ')}
            </em>
          )}
        </span>
        {arrow}
      </button>
    );
  }
  function drinksPage() {
    const almost = drinks.filter((d) => !d.check_note && !blocked(d) && missing(d).length === 1);
    const rest = drinks
      .filter((d) => !d.check_note && !blocked(d) && missing(d).length > 1)
      .sort((a, b) => missing(a).length - missing(b).length);
    const groups: [string, BookDrink[]][] = [
      ['ready now', drinks.filter(ready)],
      ['one item away', almost],
      ['missing more', rest],
      ['check the book', drinks.filter((d) => d.check_note)],
      ['unavailable', drinks.filter((d) => !d.check_note && blocked(d))],
    ];
    return groups.map(
      ([title, ds]) =>
        ds.length > 0 && (
          <Fragment key={title}>
            <h3>{title}</h3>
            {ds.map(drinkRow)}
          </Fragment>
        ),
    );
  }
  function stockPage() {
    const groups = [...sections[section]];
    if (section === 1) {
      for (const i of stock) {
        if (!sections.flat().includes(i.group_name) && !groups.includes(i.group_name))
          groups.push(i.group_name);
      }
    }
    return (
      <>
        <div className="group">
          <h3>on hand</h3>
          {dropdown('Stock group', ['Fresh', 'Cabinet', 'Prep'], section, stockSection)}
        </div>
        <p className="sub">
          {
            [
              'Check fresh items before hosting. They stay checked until you turn them off.',
              'Tap an item when you stock it or run out.',
              'Mark a batch only when it’s ready to pour.',
            ][section]
          }
        </p>
        {groups.map((g) => (
          <Fragment key={g}>
            {section === 1 && <h3>{g.toLowerCase()}</h3>}
            {stock
              .filter((i) => i.group_name === g)
              .sort((a, b) => a.id - b.id)
              .map((i) =>
                section === 2
                  ? row(() => openItem(i.name), i.name, i.on_hand ? 'Ready' : 'Not prepared')
                  : line(i.name),
              )}
          </Fragment>
        ))}
      </>
    );
  }
  function shop() {
    const ranking = rankings().filter(
      ({ n }) => [purchase(n), staple(n), group(n) === 'Fresh', batch(n)][filter],
    );
    const quick = ranking.filter((x) => x.wins.length && purchase(x.n));
    return (
      <>
        {!!quick.length && (
          <>
            <h3>buy one, make a drink</h3>
            {quick.map((x) => row(() => openItem(x.n), x.n, list(x.wins)))}
          </>
        )}
        <div className="group">
          <h3>missing</h3>
          {dropdown(
            'Shopping category',
            ['All purchases', 'Cabinet staples', 'Fresh', 'Prep'],
            filter,
            category,
          )}
        </div>
        <p className="sub">
          {filter === 3
            ? 'Open a batch to see its ingredients and method.'
            : 'Counts include prep and alternatives. Tap to see the drinks.'}
        </p>
        {ranking.length ? (
          ranking.map(({ n, uses }) => row(() => openItem(n), n, group(n), uses.length))
        ) : (
          <p>Nothing missing here.</p>
        )}
      </>
    );
  }
  function home() {
    return (
      <>
        <h2>secret menu</h2>
        {switches(
          ['Drinks', 'On hand', 'Shop'],
          tabs.findIndex((t) => t === page.screen),
          tab,
        )}
        <div className="top">
          <span>
            {menu.recipes.length} of {drinks.length} ready
          </span>
          <button
            className="link"
            onClick={() => {
              omit([]);
              go({ screen: 'plan' });
              void dashi();
            }}
          >
            Plan for guests →
          </button>
        </div>
        {page.screen === 'drinks' ? drinksPage() : page.screen === 'stock' ? stockPage() : shop()}
      </>
    );
  }
  function recipe(id: number) {
    const d = drinks.find((x) => x.id === id);
    if (!d) return <p>This recipe is no longer in the catalog.</p>;
    const miss = choices(d);
    const need = Array.from(new Set(miss.flat()));
    return (
      <>
        <div className="flex">
          <h2 style={{ flex: 1 }}>{d.name}</h2>
          <span className="hero">
            <Art name={d.glass} />
          </span>
        </div>
        <em>{d.source_bar}</em>
        <small>{d.source_address}</small>
        <p>{d.blurb}</p>
        {(d.check_note || blocked(d)) && <p className="notice note">{d.check_note || blocked(d)}</p>}
        {ready(d) && (
          <div className="notice">
            <b>Ready on the secret menu</b>
          </div>
        )}
        {!!need.length && (
          <>
            <h3>missing</h3>
            {need.map((n) =>
              batch(n)
                ? row(() => openItem(n), n, 'See ingredients and prep')
                : line(n, miss.some((a) => a.length > 1 && a.includes(n)) ? 'Either option works' : ''),
            )}
          </>
        )}
        <h3>recipe</h3>
        <small>{[d.glass, d.garnish].filter(Boolean).join(' · ')}</small>
        <ul>
          {d.ingredients.map((i, k) => (
            <li key={k}>
              {i.amount} {i.detail || (lowerCase.has(i.name) ? i.name.toLowerCase() : i.name)}
              {i.alternative ? ' or ' + i.alternative.name : ''}
              {i.optional ? ' (optional)' : ''}
            </li>
          ))}
        </ul>
        <ol>
          {d.method.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ol>
        {d.ingredients
          .filter((i) => batch(i.name) && i.on_hand)
          .map((i) => row(() => openItem(i.name), i.name, 'Batch ready'))}
        <p className="section sub" style={{ paddingTop: 14 }}>
          {[d.source_book, d.source_page].filter(Boolean).join(' · ')}
        </p>
      </>
    );
  }
  function ingredient(n: string) {
    const i = byName.get(n);
    if (!i) return <p>This item is no longer in the cabinet.</p>;
    if (batch(n))
      return (
        <>
          <h2>{n}</h2>
          {line(n, 'Finished batch')}
          <h3>for the batch</h3>
          {i.parts?.map((opts) =>
            opts.map((x) => line(x, opts.length > 1 ? 'Use one of these sweeteners' : '')),
          )}
          <h3>method</h3>
          <ol>
            {i.prep?.map((m, k) => (
              <li key={k}>{m}</li>
            ))}
          </ol>
          <small>{list(uses(n))}</small>
        </>
      );
    return (
      <>
        <h2>{n}</h2>
        <p>{i.group_name}</p>
        {line(n, i.on_hand ? 'On hand' : 'Mark on hand')}
        <h3>used in</h3>
        {uses(n).map(drinkRow)}
      </>
    );
  }
  function plan() {
    const { newOnes, prep } = outcome(marked);
    const total = newOnes.length + prep.length;
    const adjust = () => {
      omit([]);
      if (body.current) body.current.scrollTop = 0;
    };
    return (
      <>
        <h2>plan for guests</h2>
        {switches(['All items', 'Fresh only'], Number(fresh), (i) => {
          if (!sending) {
            onlyFresh(!!i);
            adjust();
          }
        })}
        {switches(['Up to 5', 'Up to 8'], cap === 5 ? 0 : 1, (i) => {
          if (!sending) {
            limit(i ? 8 : 5);
            adjust();
          }
        })}
        <div aria-live="polite">
          <h3>{total ? 'adds ' + count(total) : 'no new drinks'}</h3>
          {!!newOnes.length && (
            <p>
              <b className="strong">After shopping</b> · {list(newOnes)}
            </p>
          )}
          {!!prep.length && (
            <p>
              <b className="strong">After prep</b> · {list(prep)}
            </p>
          )}
        </div>
        {selected.length ? (
          <p className="sub">
            {count(marked.length, 'item')} selected.{' '}
            {fresh ? 'Fresh items only.' : 'Includes any bottles you need.'}
          </p>
        ) : (
          <p>
            {fresh
              ? 'Fresh groceries alone won’t open another drink. Try All items to include the missing bottles and pantry items.'
              : 'No purchases in this range would open another drink.'}
          </p>
        )}
        {selected.map((n) =>
          check(
            () => omit((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n])),
            n,
            marked.includes(n),
            cart.includes(n) ? 'Already on the list' : fresh ? '' : group(n),
            sending,
          ),
        )}
        {!!selected.length && (
          <>
            {status === 'retry' || status === 'stale' ? (
              <>
                <p className="inlineError" role="alert">
                  {status === 'retry'
                    ? 'Couldn’t confirm the Dashi list. Check it again before adding.'
                    : 'Stock changed. Refresh the plan before adding.'}
                </p>
                <button
                  className="primary"
                  disabled={busy}
                  onClick={async () => {
                    if (status === 'stale' && !(await update())) return;
                    void dashi();
                  }}
                >
                  {status === 'retry' ? 'Check Dashi again' : 'Refresh plan'}
                </button>
              </>
            ) : (
              <button
                className="primary"
                disabled={status !== 'ok' || !remaining.length || busy}
                onClick={() => dashi(true)}
              >
                {status === 'loading'
                  ? 'Checking Dashi…'
                  : sending
                    ? 'Adding to Dashi…'
                    : remaining.length
                      ? 'Add ' + count(remaining.length, 'item') + ' to Dashi'
                      : 'No new items to add'}
              </button>
            )}
            <small>Shopping adds to the list. Mark items on hand once you have them.</small>
          </>
        )}
        {status === 'ok' && !!cart.length && (
          <button className="link" onClick={() => go({ screen: 'cart' })}>
            View Dashi list →
          </button>
        )}
        {!!prep.length && (
          <>
            <h3>prep before serving</h3>
            {prep.map((d) =>
              row(
                () => openDrink(d.id),
                d.name,
                choices(d).flat().filter(batch).join(', ') +
                  (d.name === 'The Pink Line' ? ' · At least 48 hours' : ''),
              ),
            )}
          </>
        )}
      </>
    );
  }
  function cartView() {
    return (
      <>
        <h2>Dashi list</h2>
        <p>These items are on the shared shopping list.</p>
        {cart.map((n) => (
          <div className="row" key={n}>
            <span>
              {n}
              <small>Daizu · {group(n)}</small>
            </span>
          </div>
        ))}
        <button className="link" onClick={() => tab(1)}>
          Check what’s on hand →
        </button>
      </>
    );
  }
  return (
    <section className="cabinet" aria-label="Secret menu" onClick={() => say(null)}>
      <header>
        <div className="brand">
          <Logo size={28} color="currentColor" />
          <span className="logo">daizu</span>
          <span className="jp">大豆</span>
        </div>
        <button className="back" disabled={sending} onClick={back}>
          {history.current.length ? '← back' : '← more'}
        </button>
      </header>
      <div className="body" ref={body} tabIndex={-1}>
        {page.screen === 'drink'
          ? recipe(page.id)
          : page.screen === 'item'
            ? ingredient(page.name)
            : page.screen === 'plan'
              ? plan()
              : page.screen === 'cart'
                ? cartView()
                : home()}
      </div>
      {error ? (
        <div className="toast" role="alert">
          <span>{error}</span>
          <button disabled={busy} onClick={() => update()}>
            Refresh
          </button>
        </div>
      ) : (
        <div className="toast" role="status">
          {toast && (
            <>
              <span>{toast.message}</span>
              <button disabled={busy} onClick={() => toggle(toast.name)}>
                Undo
              </button>
              <button onClick={() => say(null)}>Done</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
