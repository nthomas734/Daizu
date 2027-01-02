'use client';
import { useEffect, useRef, useState } from 'react';
import type { Order, Pour, ServiceMenu } from '@/lib/menu';
import { Library } from './library/Library';
import { Cabinet } from './Cabinet';
import { Art } from './GlassIcon';

async function service(change?: object, inventory = false): Promise<ServiceMenu> {
  const r = await fetch(inventory ? '/api/service?inventory' : '/api/service', {
    cache: 'no-store',
    ...(change
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change) }
      : {}),
  });
  if (!r.ok)
    throw Error(
      r.status === 409
        ? 'Stock changed or that name is already in use. Check the list and try again.'
        : 'Couldn’t update stock. Try again.',
    );
  return r.json();
}
export function Inventory({ open, show, exitTab, badge, initial }: {
  open: boolean; show: (value: boolean) => void;
  exitTab: (tab: 'queue' | 'order' | 'beans' | 'more') => void;
  badge: number; initial: string;
}) {
  const [legacy, setLegacy] = useState(false);
  const [serviceRevision, changed] = useState(0);
  const entry = useRef<HTMLButtonElement>(null);
  const scroll = useRef<number | null>(null);
  useEffect(() => {
    if (!open && scroll.current != null) {
      window.scrollTo(0, scroll.current);
      entry.current?.focus({ preventScroll: true });
      scroll.current = null;
    }
  }, [open]);
  const [menu, set] = useState<ServiceMenu | null>(null);
  const [adding, add] = useState('');
  const [error, fail] = useState('');
  const [busy, wait] = useState(false);
  const [copied, copy] = useState(false);
  async function update(change?: object) {
    wait(true);
    fail('');
    try {
      const next = await service(change, true);
      set(next);
      if (change) changed(value => value + 1);
      if (change && 'op' in change && change.op === 'add') add('');
      return next;
    } catch (e) {
      fail((e as Error).message);
      try {
        set(await service(undefined, true));
      } catch {}
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    update();
  }, []);
  if (legacy && open && menu)
    return <Cabinet menu={menu} busy={busy} error={error} update={update} close={() => { setLegacy(false); show(false); }} />;
  return (
    <section className="bottles" aria-busy={busy}>
      {!open && error && (
        <p role="alert">
          {error} <button onClick={() => update()}>Refresh</button>
        </p>
      )}
      {!open && menu && (
        <>
          <button type="button" className="cabinetEntry" onClick={() => {
            const source = new URLSearchParams(window.location.search).get('from');
            window.location.assign('/barista/tonight' + (source === 'bar' ? '?from=bar' : ''));
          }}>
            <span>Tonight’s pick<small>Check the cabinet · Plan a shop</small></span>
            <span aria-hidden="true">›</span>
          </button>
          <div className="shelfHeading">
            <h2>guest ordering</h2>
            <button
              className="wineSwitch"
              disabled={busy}
              aria-label="Guest ordering"
              aria-pressed={menu.hosting}
              onClick={() => update({ op: 'hosting', value: !menu.hosting })}
            >
              {menu.hosting ? 'Open' : 'Closed'}
            </button>
          </div>
          <p>{menu.hosting ? 'Anyone with the link can order from the bar.' : 'The guest link is closed.'}</p>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(location.origin + '/guest');
                copy(true);
                setTimeout(() => copy(false), 1800);
              } catch {
                fail(location.origin + '/guest');
              }
            }}
          >
            {copied ? 'Copied' : 'Copy guest link'}
          </button>
        </>
      )}
      <Library
        key={serviceRevision}
        initial={initial}
        badge={badge}
        exitTab={exitTab}
        show={value => {
          if (value) scroll.current = window.scrollY;
          show(value);
          if (!value && open) void update();
        }}
        fallback={menu && !!menu.catalog?.length && (
            <button
              className="cabinetEntry"
              ref={entry}
              onClick={() => {
                scroll.current = window.scrollY;
                setLegacy(true);
                show(true);
              }}
            >
              <span>
                Secret menu
                <small>
                  {menu.recipes.length} of {menu.catalog.length} ready
                </small>
              </span>
              <span aria-hidden="true">›</span>
            </button>
        )}
      />
      {!open && menu && (
        <>
          <h2>beer &amp; wine</h2>
          <p>Count individual beers. Turn on the wines you’re pouring by the glass.</p>
          {['beer', 'wine'].map((kind) => (
            <div key={kind}>
              <div className="shelfHeading">
                <h3>{kind}</h3>
                <button onClick={() => add(kind)}>+ add {kind}</button>
              </div>
              {adding === kind && (
                <form
                  id="bottleForm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    update({
                      op: 'add',
                      kind,
                      name: data.get('name'),
                      note: data.get('note'),
                      qty: Number(data.get('qty') || 1),
                    });
                  }}
                >
                  <label>
                    {kind === 'wine' ? 'Wine type' : 'Menu name'}
                    <input
                      name="name"
                      maxLength={15}
                      required
                      placeholder={kind === 'beer' ? 'Hazy IPA' : 'Malbec'}
                    />
                  </label>
                  <label>
                    Details (optional)
                    <input
                      name="note"
                      maxLength={70}
                      placeholder={kind === 'beer' ? 'Brewery or tasting note' : 'Producer or vintage'}
                    />
                  </label>
                  {kind === 'beer' && (
                    <label>
                      How many?
                      <input name="qty" type="number" defaultValue={1} min={1} max={99} required />
                    </label>
                  )}
                  <div>
                    <button type="button" onClick={() => add('')}>
                      Cancel
                    </button>
                    <button disabled={busy} type="submit">
                      Add {kind}
                    </button>
                  </div>
                </form>
              )}
              {menu.pours
                .filter((p) => p.kind === kind)
                .sort((a, b) => Number(!a.qty) - Number(!b.qty))
                .map(({ id, qty, name, note }) => {
                  const change = (value: number) => update({ op: 'qty', id, value, qty });
                  return (
                    <div key={id} className={'bottleLine' + (qty ? '' : ' emptyPour')}>
                      <div>
                        <b>{name}</b>
                        {note && <small>{note}</small>}
                      </div>
                      {kind === 'beer' ? (
                        <div className="beerCount">
                          <button
                            disabled={busy || !qty}
                            aria-label={'remove one ' + name}
                            onClick={() => change(qty - 1)}
                          >
                            −
                          </button>
                          <span aria-live="polite">{qty || 'out'}</span>
                          <button
                            disabled={busy || qty >= 99}
                            aria-label={'add one ' + name}
                            onClick={() => change(qty + 1)}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          disabled={busy}
                          className="wineSwitch"
                          aria-pressed={!!qty}
                          aria-label={'offer ' + name}
                          onClick={() => change(qty ? 0 : 1)}
                        >
                          {qty ? 'Serving' : 'Off'}
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          ))}
          {!!menu.ingredients.length && (
            <>
              <h2>on hand</h2>
              <p>tap when something runs out or arrives</p>
              {Array.from(new Set(menu.ingredients.map((i) => i.group_name))).map((group) => (
                <div key={group}>
                  <p className="hsub">{group.toLowerCase()}</p>
                  <div className="hchips">
                    {menu.ingredients
                      .filter((i) => i.group_name === group)
                      .map((i) => (
                        <button
                          key={i.id}
                          className={'hchip' + (i.on_hand ? '' : ' out')}
                          disabled={busy}
                          aria-pressed={i.on_hand}
                          onClick={() =>
                            update({ op: 'stock', id: i.id, previous: i.on_hand, value: !i.on_hand })
                          }
                        >
                          {i.name.toLowerCase()}
                        </button>
                      ))}
                  </div>
                </div>
              ))}
              <h2 style={{ marginTop: 26 }}>one bottle away</h2>
              <p>what buying one thing would add</p>
              {menu.away?.length ? (
                <ul className="away">
                  {menu.away.map((i) => (
                    <li key={i.name}>
                      <b>{i.name.toLowerCase()}</b>
                      <span>{i.drinks.join(', ')}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Nothing is exactly one item short.</p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
export function PourInfo({ pour }: { pour: Pour }) {
  const [qty, set] = useState<number | null>(null);
  const [error, fail] = useState(false);
  async function check(change?: object) {
    try {
      const data = await service(change);
      set(data.pours.find((p) => p.id === pour.id)?.qty ?? 0);
      fail(false);
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    check();
  }, [pour.id]);
  return (
    <>
      <div
        className="simpleServe"
        style={{
          display: 'flex',
          gap: 14,
          alignItems: 'center',
          background: '#1b3a2f',
          color: '#f5ede0',
          borderRadius: 14,
          padding: '0 16px',
        }}
      >
        <Art name={pour.kind} />
        <div>
          {pour.kind === 'beer' ? 'One beer' : 'One glass of wine'}
          {pour.note && <p>{pour.note}</p>}
        </div>
      </div>
      {error ? (
        <button onClick={() => check()}>Refresh stock</button>
      ) : (
        qty !== null &&
        (pour.kind === 'beer' ? (
          <p>{qty ? qty + ' left after this order.' : 'Last one. It’s off the menu.'}</p>
        ) : (
          <button
            className="lastGlass"
            onClick={() => check({ op: 'qty', id: pour.id, qty, value: qty ? 0 : 1 })}
          >
            {qty ? 'Last glass? Take off menu' : 'Off menu · put back'}
          </button>
        ))
      )}
    </>
  );
}
export function OutButton({ id, ticket, close }: { id: number; ticket: number; close: () => void }) {
  const [armed, arm] = useState(false);
  const [busy, wait] = useState(false);
  useEffect(() => {
    if (armed) {
      const t = setTimeout(() => arm(false), 4000);
      return () => clearTimeout(t);
    }
  }, [armed]);
  return (
    <button
      style={{ marginLeft: 'auto' }}
      disabled={busy}
      className={'outbtn' + (armed ? ' armed' : '')}
      onClick={async () => {
        if (!armed) return arm(true);
        wait(true);
        try {
          await service({ op: 'out', id, ticket });
          close();
        } catch {
          alert('Couldn’t close this ticket. Check the queue.');
          wait(false);
        }
      }}
    >
      {armed ? "tap again: we're out" : 'out?'}
    </button>
  );
}
export function DripMethod({ two, toggle, id }: { two: boolean; toggle: (v: boolean) => void; id: number }) {
  const [other, set] = useState<Order>();
  useEffect(() => {
    fetch('/api/orders')
      .then((r) => r.json())
      .then((d) =>
        set(
          d.orders?.find(
            (o: Order) =>
              o.id !== id && o.drink === 'DRIP COFFEE' && ['received', 'brewing'].includes(o.status),
          ),
        ),
      )
      .catch(() => {});
  }, [id]);
  return (
    <>
      <div className="brewChoice" role="group" aria-label="Brewing method">
        <button aria-pressed={!two} onClick={() => toggle(false)}>
          V60 · 1 cup
        </button>
        <button aria-pressed={two} onClick={() => toggle(true)}>
          Chemex · 2 cups
        </button>
      </div>
      {other && <p>Another drip coffee is waiting for {other.customer}.</p>}
    </>
  );
}
