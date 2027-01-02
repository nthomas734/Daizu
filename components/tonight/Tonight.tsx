'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  cabinetOrder,
  method,
  moods,
  pick,
  plansFor,
  states,
  planName as name,
  type Mood,
  type Person,
  type Plan,
  type Snapshot,
  type Stock,
  type HistoryRow,
} from '@/lib/tonight';
import { CabinetCheck } from './CabinetCheck';
import { TonightShop } from './TonightShop';
import { DrinkDetail } from './DrinkDetail';
import '../library/fonts.css';
import './tonight.css';

type View = 'pick' | 'detail' | 'check' | 'stock' | 'shop' | 'index';
type Screen = { view: View; id?: number };
type Go = (view: View, id?: number) => void;
function screen(): Screen {
  const q = new URLSearchParams(location.search);
  const view = q.get('view') as View;
  return {
    view: ['check', 'detail', 'stock', 'shop', 'index'].includes(view) ? view : 'pick',
    id: Number(q.get('id')) || undefined,
  };
}
function badge(p: Plan) {
  const swaps = p.lines.filter((l) => l.swap),
    swap = swaps[0];
  const citrus = p.lines.filter((x) => ['Lemon', 'Lime', 'Grapefruit', 'Orange'].includes(x.item.name));
  const low = citrus.find((x) => x.item.level === 'low');
  return (
    <div className="tn-tags">
      {swaps.length > 1 ? (
        <span className="tn-gold">{swaps.length} stand-ins</span>
      ) : swap?.swap ? (
        <span className="tn-gold">
          Stand-in · {swap.item.name} for {swap.swap.for}
        </span>
      ) : (
        <span>{method(p.drink)}</span>
      )}
      {low ? <span>Low on {low.item.name}</span> : !citrus.length ? <span>No citrus needed</span> : null}
    </div>
  );
}
function summary(p: Plan) {
  const items = p.lines.map(
    ({ item }) =>
      item.bottle?.replace(' Bottled-in-Bond', '') ||
      item.name
        .replace('Amaro Nonino Quintessentia', 'Amaro Nonino')
        .replace(/^(Mint|Lemon|Lime|Orange|Honey syrup|Simple syrup|Demerara syrup)$/i, (s) =>
          s.toLowerCase(),
        ),
  );
  if (items.includes('Orange bitters') && items.includes('Angostura bitters'))
    return items
      .filter((i) => !['Orange bitters', 'Angostura bitters'].includes(i))
      .concat('both bitters')
      .join(', ');
  return items.join(', ');
}

function Picks({
  plans,
  history,
  mood,
  change,
  go,
}: {
  plans: Plan[];
  history: HistoryRow[];
  mood: Mood;
  change: (m: Mood) => void;
  go: Go;
}) {
  const { ready, prep, shop } = pick(plans, mood, history);
  return (
    <>
      <div className="tn-kicker">Tonight · From what you have</div>
      <h1>tonight's pick</h1>
      <div className="tn-moods" role="group" aria-label="Mood">
        {moods.map((m) => (
          <button key={m} aria-pressed={mood === m} onClick={() => change(m)}>
            {m}
          </button>
        ))}
      </div>
      <div role="status" className="tn-sub">
        {ready.length
          ? ready.length + ' you can make right now · No shopping'
          : 'No ' + mood.toLowerCase() + ' drinks ready right now'}
      </div>
      {ready.map((p) => (
        <button
          key={p.drink.id}
          className={'tn-card tn-pick' + (p.lines.some((l) => l.swap) ? ' tn-accent' : '')}
          onClick={() => go('detail', p.drink.id)}
        >
          <span className="tn-title">{name(p).toLowerCase()}</span>
          <span className="tn-copy">{summary(p)}</span>
          {badge(p)}
        </button>
      ))}
      {prep.length > 0 && (
        <>
          <div className="tn-sub">One prep away</div>
          {prep.map((p) => (
            <button className="tn-row" key={p.drink.id} onClick={() => go('detail', p.drink.id)}>
              <span>
                {name(p)}
                <small>Make {p.batches[0].name}</small>
              </span>
              <span aria-hidden>→</span>
            </button>
          ))}
        </>
      )}
      {!ready.length && !prep.length && (
        <button className="tn-row" onClick={() => go('stock')}>
          Check what’s on hand <span aria-hidden>→</span>
        </button>
      )}
      <button className="tn-row tn-see" onClick={() => go('shop')}>
        <span>{shop.length ? shop.length + ' more with a quick shop' : 'Choose drinks for tonight'}</span>
        <span className="tn-sub">See shop</span>
      </button>
    </>
  );
}

function Index({
  plans,
  go,
  stock,
  query,
  type,
}: {
  plans: Plan[];
  go: Go;
  stock?: ReturnType<typeof cabinetOrder>;
  query: string;
  type: (s: string) => void;
}) {
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f’']/g, '')
      .toLowerCase();
  const matches = (s: string) => fold(s).includes(fold(query.trim()));
  const items = stock?.filter((i) => matches(i.name + ' ' + (i.bottle || '')));
  const drinks = plans.filter((p) => matches(p.drink.name + ' ' + (p.drink.order_card?.by || '')));
  return (
    <>
      <h1>{stock ? 'cabinet' : 'all drinks'}</h1>
      <input
        aria-label={stock ? 'Find an ingredient' : 'Find a drink'}
        value={query}
        onChange={(e) => type(e.target.value)}
        type="search"
        placeholder={stock ? 'Find an ingredient' : 'Find a drink or bar'}
      />
      {items ? (
        <>
          {!query && (
            <button className="tn-row tn-see" onClick={() => go('check')}>
              Start cabinet check<span aria-hidden>→</span>
            </button>
          )}
          {!items.length && <div>No matching ingredients.</div>}
          <div>
            {items.map((i) => (
              <button key={i.id} className="tn-row" onClick={() => go('check', i.id)}>
                <span>
                  {i.name}
                  {i.bottle && <small>{i.bottle}</small>}
                </span>
                <span className="tn-sub">
                  {i.needs_check ? 'Check' : !i.on_hand ? 'Out' : i.level === 'low' ? 'Low' : 'On hand'}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {!drinks.length && <div>No matching drinks.</div>}
          {states.map((s) => {
            const group = drinks.filter((p) => p.state === s);
            if (!group.length) return null;
            return (
              <details key={s} open={!!query || s === states[0]}>
                <summary className="tn-sub">
                  {s} · {group.length}
                </summary>
                {group.map((p) => (
                  <button className="tn-row" key={p.drink.id} onClick={() => go('detail', p.drink.id)}>
                    <span>
                      {name(p)}
                      <small>
                        {[
                          p.drink.order_card?.by,
                          ...p.batches.map((i) => 'Make ' + i.name),
                          ...p.missing.map((i) => i.name),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </small>
                    </span>
                    <span aria-hidden>→</span>
                  </button>
                ))}
              </details>
            );
          })}
        </>
      )}
    </>
  );
}

export function Tonight() {
  const [current, setView] = useState<Screen>({ view: 'pick' });
  const [data, setData] = useState<Snapshot>();
  const [error, fail] = useState(false);
  const [mood, setMood] = useState<Mood>('Cozy');
  const [person, who] = useState<Person>('Nathan');
  const [query, type] = useState('');
  const [more, setMore] = useState('/barista?tab=more');
  const sequence = useRef(0);
  const [origin, setOrigin] = useState(false);
  const { view, id } = current;
  const root = useRef<HTMLElement>(null);
  async function reload() {
    const request = ++sequence.current;
    fail(false);
    try {
      const res = await fetch('/api/tonight', { cache: 'no-store' });
      if (!res.ok || res.redirected) throw Error();
      const data: Snapshot = await res.json();
      if (sequence.current === request) setData(data);
    } catch {
      if (sequence.current === request) fail(true);
    }
  }
  useEffect(() => {
    const sync = () => {
      setView(screen());
      setOrigin(!!history.state?.tonight);
      setMore(
        '/barista?tab=more' + (new URLSearchParams(location.search).get('from') === 'bar' ? '&from=bar' : ''),
      );
    };
    const refresh = () => {
      if (!document.hidden) void reload();
    };
    sync();
    void reload();
    window.addEventListener('popstate', sync);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      sequence.current++;
      window.removeEventListener('popstate', sync);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const go: Go = (view, id) => {
    if (view === 'index' || view === 'stock') type('');
    const url = new URL(location.href);
    url.searchParams.set('view', view);
    if (id) url.searchParams.set('id', String(id));
    else url.searchParams.delete('id');
    history.pushState({ tonight: true }, '', url);
    setView({ view, id });
    setOrigin(true);
    window.scrollTo(0, 0);
    root.current?.focus({ preventScroll: true });
  };
  function back() {
    if (origin) history.back();
    else if (view === 'pick') location.assign(more);
    else {
      location.replace(location.pathname + (more.includes('from=bar') ? '?from=bar' : ''));
    }
  }
  function stockChange(item: Stock) {
    sequence.current++;
    setData(
      (old) =>
        old && {
          ...old,
          menu: { ...old.menu, ingredients: old.menu.ingredients.map((i) => (i.id === item.id ? item : i)) },
        },
    );
  }
  function tasting(row: HistoryRow) {
    sequence.current++;
    setData(
      (old) =>
        old && {
          ...old,
          history: old.history
            .filter((h) => h.drink_id !== row.drink_id || row.person !== h.person)
            .concat(row),
        },
    );
  }
  const plans = useMemo(() => (data ? plansFor(data.menu) : []), [data]);
  const cabinet = useMemo(() => cabinetOrder(data?.menu.ingredients || [], plans), [data, plans]);
  const drink = plans.find((p) => p.drink.id === id);
  const shop = useMemo(
    () =>
      plans
        .slice()
        .sort((a, b) => name(a).localeCompare(name(b)))
        .map((p) => ({
          id: p.drink.id,
          name: name(p),
          lines: p.shopping,
          batches: p.batches.map((i) => i.name),
          quick: p.moods.includes(mood) && p.state === states[3] ? p.missing[0].name : undefined,
        })),
    [plans, mood],
  );
  return (
    <div className="tonight">
      <main tabIndex={-1} ref={root} className="tn-screen">
        <nav aria-label="Tonight">
          <button onClick={back}>← {view === 'pick' ? 'More' : 'Back'}</button>
          {view === 'pick' && (
            <>
              <button onClick={() => go('stock')}>Cabinet</button>
              <button onClick={() => go('index')}>All drinks</button>
            </>
          )}
          {view === 'detail' && (
            <button aria-label="Switch taster" onClick={() => who(person === 'Nathan' ? 'Dez' : 'Nathan')}>
              {person} ⇄
            </button>
          )}
        </nav>
        {error ? (
          <>
            <p role="alert">Couldn’t refresh the cabinet.</p>
            <button className="tn-action" onClick={reload}>
              Try again
            </button>
          </>
        ) : !data ? (
          <p role="status">Checking the cabinet…</p>
        ) : view === 'check' ? (
          <CabinetCheck
            items={
              id ? cabinet.filter((i) => i.id === id) : cabinet.filter((i) => i.on_hand || i.needs_check)
            }
            onChange={stockChange}
            onExit={back}
          />
        ) : view === 'stock' || view === 'index' ? (
          <Index
            key={view}
            plans={plans}
            go={go}
            stock={view === 'stock' ? cabinet : undefined}
            query={query}
            type={type}
          />
        ) : view === 'detail' ? (
          drink ? (
            <DrinkDetail
              key={id}
              plan={drink}
              person={person}
              history={data.history}
              dinner={data.dinner}
              record={tasting}
              changed={stockChange}
              reload={reload}
              shop={() => go('shop', id)}
            />
          ) : (
            <p>This drink isn’t in rotation.</p>
          )
        ) : view === 'shop' ? (
          <TonightShop
            drinks={shop}
            initial={drink ? [drink.drink.id] : []}
            onExit={() => {
              back();
              void reload();
            }}
          />
        ) : (
          <Picks plans={plans} history={data.history} mood={mood} change={setMood} go={go} />
        )}
      </main>
    </div>
  );
}
