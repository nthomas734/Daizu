'use client';
import { useState, useEffect, useLayoutEffect, useMemo, useRef, type FormEvent } from 'react';
import { HIGHBALL_SPIRITS, type ServiceMenu, type Favorite } from '@/lib/menu';
import { currentEndpoint } from '@/lib/push';
import { Art } from '../GlassIcon';
import { RecipeArt } from './RecipeArt';
import { availablePairs, reviewPour, tonight, whiskeyDrink } from './ordering';
import { cardFor, catalog, identity, normalize, join, type Card, type Drink } from './drink-card';
import '../library/fonts.css';
import './order.css';
import { FlightGlass } from './FlightGlass';

type Props = {
  initial: Drink;
  flightBack?: 'index' | 'cocktails' | 'secret menu' | 'back';
  back: () => void;
  sent: (id: number) => void;
  guest?: boolean;
  service?: ServiceMenu;
  featured?: boolean;
  surprise?: boolean;
  refresh?: () => void;
};
type Page = 'order' | 'gallery' | 'ticket';

function Drawing({ drink }: { drink: Drink }) {
  return (
    <span className="art" aria-hidden>
      {'kind' in drink ? <RecipeArt recipe={drink} /> : <Art name={drink.name} />}
    </span>
  );
}
function Ingredients({ card: c, ticket = false }: { card: Card; ticket?: boolean }) {
  const names = new Set(
    c.lines.map((l) => {
      const juice = /^(lemon|lime|orange)$/i.test(l.name) && /juice/i.test(l.detail || '');
      return (
        (juice ? 'fresh ' + l.name.toLowerCase() + ' juice' : l.name) + (l.optional ? ' (optional)' : '')
      );
    }),
  );
  const info = [
    ['Glass', c.glass],
    ['Garnish', c.garnish],
    ['Yield', c.serves],
  ];
  if (!c.lines.length) return null;
  return (
    <>
      <details id={ticket ? undefined : 'ingredients'}>
        <summary>
          {ticket ? (
            'Ingredients per drink'
          ) : (
            <>
              Ingredients <span>Amounts</span>
            </>
          )}
        </summary>
        <div className="recipe">
          <ul>
            {c.lines.map((line, k) => {
              const detail = line.detail?.trim();
              const prefix = line.name + ' (';
              return (
                <li key={k}>
                  <div>
                    {line.name}
                    {detail && normalize(detail) !== normalize(line.name) && (
                      <small>
                        {detail.toLowerCase().startsWith(prefix.toLowerCase())
                          ? detail.slice(prefix.length).replace(/\)$/, '')
                          : detail}
                      </small>
                    )}
                    {!!line.alternatives?.length && <small>or {line.alternatives.join(' / ')}</small>}
                    {line.optional && <small>Optional</small>}
                  </div>
                  <span className="amount">{line.amount}</span>
                </li>
              );
            })}
          </ul>
          {info.map(
            ([label, value]) =>
              value &&
              !/^unspecified$/i.test(value) &&
              !(label === 'Garnish' && c.lines.some((l) => normalize(l.name) === normalize(value))) && (
                <p key={label}>
                  <span>{label}</span>
                  {value}
                </p>
              ),
          )}
          {c.book && <p className="source">{join(c.book === c.by ? '' : c.book, c.page)}</p>}
        </div>
      </details>
      {!ticket && (
        <p id="names">
          {[...names].map((n) => (
            <span key={n}>{n}</span>
          ))}
        </p>
      )}
    </>
  );
}
function Usual({ u, apply, remove }: { u: Favorite; apply: () => void; remove: () => void }) {
  const [armed, arm] = useState(false);
  const held = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clear = () => clearTimeout(timer.current);
  useEffect(() => clear, []);
  return (
    <button
      type="button"
      onPointerDown={() => {
        held.current = false;
        timer.current = setTimeout(() => {
          held.current = true;
          arm(true);
        }, 600);
      }}
      onPointerLeave={clear}
      onPointerUp={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Delete') arm(true);
        if (e.key === 'Escape') arm(false);
      }}
      onClick={() => {
        if (held.current) {
          held.current = false;
          return;
        }
        if (armed) remove();
        else apply();
      }}
    >
      {armed
        ? 'Remove this usual? Tap to remove'
        : join('Use ' + u.customer + '’s usual', u.quantity + ' × ' + u.drink, u.spirit, u.notes)}
    </button>
  );
}

export function CocktailOrder(props: Props) {
  const { initial, service, guest = false, back } = props;
  const [drink, choose] = useState(initial);
  const [generation, next] = useState(0);
  const [page, show] = useState<Page>('order');
  const [edition, setEdition] = useState<ServiceMenu>();
  const [failure, fail] = useState(false);
  const [revision, refresh] = useState(0);
  const [search, filter] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const selected = useRef('');
  const [name, setName] = useState('');
  const nameKey = guest ? 'daizu-visitor-name' : 'daizu-name';
  const needsCatalog = !guest && (!service || page === 'gallery' || !!edition);
  const menu = edition ?? service;
  const flight = !guest && 'kind' in drink && (props.flightBack || ((!props.featured || drink !== initial) && drink.flight));
  const tone = flight && page !== 'gallery' ? '#421821' : '#1A2A3F';

  useLayoutEffect(() => {
    const meta = document.querySelector('meta[name=theme-color]');
    const old = meta?.getAttribute('content');
    meta?.setAttribute('content', tone);
    try {
      setName((guest ? sessionStorage : localStorage).getItem(nameKey) || '');
    } catch {}
    return () => {
      if (old) meta?.setAttribute('content', old);
    };
  }, [nameKey, guest, tone]);

  // Guests only receive the board's public projection. Load the full
  // household catalog when needed, then keep its offers fresh.
  useEffect(() => {
    if (!needsCatalog) return;
    const ac = new AbortController();
    let pending = false;
    async function read() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const r = await fetch('/api/service?inventory', { cache: 'no-store', signal: ac.signal });
        if (!r.ok) throw Error();
        const m = await r.json();
        if (!m.catalog) throw Error();
        if (!ac.signal.aborted) {
          setEdition(m);
          fail(false);
        }
      } catch {
        if (!ac.signal.aborted) fail(true);
      } finally {
        pending = false;
      }
    }
    read();
    const timer = setInterval(read, 15000);
    document.addEventListener('visibilitychange', read);
    return () => {
      ac.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', read);
    };
  }, [needsCatalog, revision]);

  const entries = useMemo(() => (edition ? catalog(edition) : []), [edition]);
  const terms = normalize(search).split(' ');
  const matches = entries.filter((row) => terms.every((t) => row.words.includes(t)));
  const openGallery = () => show('gallery');
  const openDrink = (d: Drink) => {
    if (page === 'gallery') scrollTop.current = list.current?.scrollTop || 0;
    selected.current = identity(d);
    if (page === 'gallery') next((v) => v + 1);
    choose(d);
    show('order');
  };
  useLayoutEffect(() => {
    if (page === 'gallery' && list.current) {
      list.current.scrollTop = scrollTop.current;
      const row = Array.from(list.current.querySelectorAll('button')).find(
        (b) => b.dataset.key === selected.current,
      );
      (row || document.querySelector<HTMLElement>('#gallery h1'))?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest' });
    } else if (page === 'order') {
      document.querySelector<HTMLElement>('.order-screen .hero h1')?.focus({ preventScroll: true });
    } else if (page === 'ticket')
      document.querySelector<HTMLElement>('#ticket h1')?.focus({ preventScroll: true });
  }, [page, drink, !!menu]);

  return (
    <main
      className={'order-screen' + (flight && page === 'order' ? ' flight-order' : '')}
      style={{ '--wine': tone, zIndex: 45 } as React.CSSProperties}
      aria-label="Daizu order"
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        if (page === 'gallery' && e.target instanceof HTMLInputElement && search) return;
        if (page !== 'order') {
          show('order');
          return;
        }
        const details = document.querySelector<HTMLDetailsElement>('#ingredients[open]');
        if (details) details.open = false;
        else if (!guest && !props.flightBack) openGallery();
        else back();
      }}
    >
      <style>{`html{overflow:hidden;overscroll-behavior:none;background:${tone}!important;min-height:calc(100% + env(safe-area-inset-top,0px))}
    body{position:fixed;inset:0;min-height:0!important;overscroll-behavior:none;background:none!important}`}</style>
      {menu ? (
        <OrderForm
          {...props}
          drink={drink}
          key={identity(drink) + ':' + generation}
          featured={props.featured && drink === initial}
          surprise={props.surprise && generation === 0}
          page={page}
          show={show}
          openGallery={openGallery}
          choose={openDrink}
          name={name}
          setName={setName}
          nameKey={nameKey}
          menu={menu}
          refresh={() => {
            refresh((r) => r + 1);
            props.refresh?.();
          }}
        />
      ) : (
        <section className="view">
          <div className="bar">
            <button className="mono" onClick={back}>
              ← back
            </button>
          </div>
          <div className="page">
            {failure ? (
              <button className="retry" onClick={() => refresh((r) => r + 1)}>
                Couldn’t check stock. Try again
              </button>
            ) : (
              'Checking stock…'
            )}
          </div>
        </section>
      )}
      {!guest && (
        <section className="view" id="gallery" hidden={page !== 'gallery'} aria-label="Collection">
          <div className="bar">
            <button className="mono" onClick={() => show('order')}>
              ← back
            </button>
          </div>
          <div className="shelf">
            <h1 tabIndex={-1}>collection</h1>
            <input
              type="search"
              className="field"
              value={search}
              onChange={(e) => {
                filter(e.target.value);
                scrollTop.current = 0;
                selected.current = '';
                if (list.current) list.current.scrollTop = 0;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') list.current?.querySelector('button')?.focus();
              }}
              placeholder="Drink, credit or ingredient"
              aria-label="Search drinks, credits or ingredients"
              autoComplete="off"
              autoCorrect="off"
            />
            <span id="count" role="status">
              {failure ? (
                <button className="retry" onClick={() => refresh((r) => r + 1)}>
                  Couldn’t refresh. Try again
                </button>
              ) : edition ? (
                matches.length + (matches.length === 1 ? ' drink' : ' drinks')
              ) : (
                'Loading…'
              )}
            </span>
          </div>
          <div className="page scroll" ref={list} id="results">
            {page === 'gallery' &&
              matches.map(({ d, c, status }) => (
                <button
                  className="entry"
                  key={identity(d)}
                  data-key={identity(d)}
                  onClick={() => openDrink(d)}
                >
                  <Drawing drink={d} />
                  <span>
                    <span className="serif">{c.name}</span>
                    <span className="credit">{c.by}</span>
                    {status && <span className="mono">{status}</span>}
                  </span>
                </button>
              ))}
            {edition && !matches.length && (
              <div className="empty">
                No drinks found.
                <br />
                <button onClick={() => filter('')}>Clear search</button>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

function OrderForm({
  flightBack,
  drink,
  guest = false,
  menu,
  featured,
  surprise,
  back,
  refresh,
  sent,
  page,
  show,
  openGallery,
  choose,
  name,
  setName,
  nameKey,
}: Props & {
  drink: Drink;
  menu: ServiceMenu;
  page: Page;
  show: (page: Page) => void;
  openGallery: () => void;
  choose: (d: Drink) => void;
  name: string;
  setName: (n: string) => void;
  nameKey: string;
}) {
  const book = 'kind' in drink ? drink : null;
  const whiskey = !book && whiskeyDrink(drink.name);
  const highball = !book && drink.name === 'HOUSE HIGHBALL';
  const choices = menu.whiskey ?? [];
  const pairs = availablePairs(menu, HIGHBALL_SPIRITS);
  const first = whiskey ? choices[0]?.name : highball ? pairs[0]?.id : undefined;
  const [spirit, setSpirit] = useState(first);
  const [qty, quantity] = useState(1);
  const [notes, note] = useState('');
  const [save, setSave] = useState(false);
  const [usuals, setUsuals] = useState<Favorite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, report] = useState('');
  const [rejected, reject] = useState(false);
  const recalled = useRef(false);
  const notice = useRef<HTMLDivElement>(null);
  const current = book && (featured ? tonight(menu, guest) : menu.recipes).find((r) => r.id === book.id);
  const reference =
    !featured &&
    book &&
    (book.order_card?.batch
      ? 'This recipe makes a full punch bowl.'
      : book.in_rotation === false
        ? 'This version is set aside from the rotation.'
        : book.check_note
          ? 'This version needs review.'
          : '');
  // Once an in-stock offer disappears, require a fresh selection. Never
  // silently change an order to a preview or a preview to an actual order.
  const [preview] = useState(() => !guest && (book ? !book.selection : menu.off.includes(drink.name)));
  const change =
    book && !reference && !preview
      ? reviewPour(book, current || undefined, menu.ingredients, rejected, guest)
      : null;
  const missing =
    whiskey && !choices.some((w) => w.name === spirit)
      ? 'whiskey'
      : highball && !pairs.some((p) => p.id === spirit)
        ? 'spirit and citrus'
        : '';
  const blocked = !preview && (!!change || !!missing || (!book && menu.off.includes(drink.name)));
  const canSave = !guest && !reference && !preview && !blocked && name.trim().toLowerCase() === 'dez';
  const [offered] = useState(choices);
  const c = cardFor(drink, menu.houses, spirit, whiskey ? [...choices, ...offered] : undefined, guest);
  const illustrated = !guest && book && (flightBack || (!featured && book.flight));
  if (illustrated && book.flight) {
    // The index abbreviates long names. Keep the full order-card credit here.
    c.by = book.flight.by;
    c.note = book.flight.note;
    c.story = book.flight.story;
  }
  const other = menu.recipes.filter((d) => d.side === 'bar' && d.id !== book?.id);
  const customer = name.trim() || (guest ? '' : 'Dez');
  useEffect(() => {
    if (!canSave) {
      setSave(false);
      setUsuals([]);
      return;
    }
    const ac = new AbortController();
    fetch('/api/favorites', { signal: ac.signal, cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!ac.signal.aborted)
          setUsuals(
            (data.favorites ?? []).filter(
              (u: Favorite) =>
                u.customer?.trim().toLowerCase() === 'dez' &&
                (u.subcategory?.startsWith('recipe:')
                  ? u.subcategory === identity(drink)
                  : u.drink === drink.name),
            ),
          );
      })
      .catch(() => {});
    return () => ac.abort();
  }, [drink, canSave]);
  useEffect(() => {
    if (error || blocked) notice.current?.scrollIntoView({ block: 'center' });
  }, [error, blocked, change?.message]);
  function select(value?: string) {
    setSpirit(value);
    report('');
  }
  async function remove(u: Favorite) {
    try {
      if (!(await fetch('/api/favorites?id=' + u.id, { method: 'DELETE' })).ok) throw Error();
      setUsuals((rows) => rows.filter((x) => x.id !== u.id));
    } catch {
      report('Couldn’t remove this usual.');
    }
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if (page !== 'order' || busy || blocked || reference) return;
    if (preview) {
      show('ticket');
      return;
    }
    if (!customer) {
      report('Enter your first name.');
      return;
    }
    setBusy(true);
    report('');
    try {
      try {
        (guest ? sessionStorage : localStorage).setItem(nameKey, customer);
      } catch {}
      const r = await fetch(guest ? '/api/guest' : '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'bar',
          drink: drink.name,
          customer,
          spirit: spirit ?? null,
          quantity: qty,
          strength: 'standard',
          notes: book ? '' : notes.trim(),
          saveAsFav: canSave && save,
          special: book ? { id: book.id, kind: book.kind, selection: book.selection } : null,
          pushEndpoint: guest ? null : await currentEndpoint(),
        }),
      });
      if (r.status === 409) {
        refresh?.();
        if (book) reject(true);
        else report('That pour is no longer available. Check the current choices.');
        return;
      }
      if (!r.ok) {
        report(r.status === 403 ? 'The bar is closed.' : 'Couldn’t send your order. Please try again.');
        return;
      }
      const data = await r.json();
      sent(guest ? data.id : data.order.id);
    } catch {
      report('Couldn’t send your order. Check your connection.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form className="view" id="order" autoComplete="off" hidden={page !== 'order'} onSubmit={send}>
        <div className="bar">
          {!guest && !flightBack && (
            <button type="button" className="mono" disabled={busy} onClick={openGallery}>
              ← collection
            </button>
          )}
          <button type="button" className="mono" disabled={busy} onClick={back}>
            {flightBack ? '← ' + flightBack : guest ? '← back' : 'menu →'}
          </button>
        </div>
        <div className="scroll page" id="content">
          <div className="hero">
            <div>
              <h1 tabIndex={-1} className={c.name.length > 14 ? 'long' : ''}>
                {c.name}
              </h1>
              {c.by && <p className="credit">{c.by}</p>}
            </div>
            {illustrated ? <FlightGlass drink={book} /> : <Drawing drink={drink} />}
          </div>
          {c.note && <p className="taste">{c.note}</p>}
          {surprise && other.length > 0 && (
            <button
              type="button"
              className="again"
              disabled={busy}
              onClick={() => choose(other[Math.floor(Math.random() * other.length)])}
            >
              another one →
            </button>
          )}
          {c.story && (
            <section className="story">
              <h2 className="mono">behind the drink</h2>
              <p>{c.story}</p>
            </section>
          )}
          <Ingredients card={c} />
          {whiskey && (choices.length > 1 || (!!missing && choices.length > 0)) && (
            <fieldset id="bottles">
              <legend className="caption mono">Whiskey</legend>
              <div className="choices">
                {choices.map((w) => (
                  <button
                    key={w.name}
                    type="button"
                    aria-pressed={w.name === spirit}
                    onClick={() => select(w.name)}
                  >
                    {w.label}
                    <small>{w.kind}</small>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {reference ? (
            <section id="reference">
              <h2 className="mono">Reference only</h2>
              <p>{reference}</p>
            </section>
          ) : (
            <div id="fields">
              {canSave && (
                <div id="saved">
                  {usuals.map((u) => (
                    <Usual
                      key={u.id}
                      u={u}
                      remove={() => remove(u)}
                      apply={() => {
                        setName(u.customer);
                        quantity(Math.max(1, Math.min(4, u.quantity || 1)));
                        note(book ? '' : u.notes || '');
                        if (whiskey || highball)
                          select(u.spirit ?? (whiskey ? choices.find((w) => w.kind === 'rye')?.name : first));
                        setSave(false);
                        recalled.current = true;
                      }}
                    />
                  ))}
                </div>
              )}
              <div className="pair">
                <label>
                  <span className="caption mono">name</span>
                  <input
                    className="field"
                    id="name"
                    maxLength={40}
                    required={guest}
                    value={name}
                    placeholder={guest ? 'Your first name' : 'Dez'}
                    enterKeyHint={book ? 'done' : 'next'}
                    autoCapitalize="words"
                    onChange={(e) => {
                      const next = e.target.value;
                      if (recalled.current && next.trim().toLowerCase() !== 'dez') {
                        recalled.current = false;
                        note('');
                        quantity(1);
                        select(first);
                      }
                      setName(next);
                    }}
                  />
                </label>
                <div role="group" aria-labelledby="quantity">
                  <span id="quantity" className="caption mono">
                    quantity
                  </span>
                  <div className="stepper">
                    <button
                      type="button"
                      disabled={qty <= 1}
                      aria-label="One fewer"
                      onClick={() => quantity(qty - 1)}
                    >
                      −
                    </button>
                    <output aria-label="Quantity">{qty}</output>
                    <button
                      type="button"
                      disabled={qty >= 4}
                      aria-label="One more"
                      onClick={() => quantity(qty + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
              {highball && !!pairs.length && (
                <fieldset id="pairing">
                  <legend className="caption mono">Spirit and citrus</legend>
                  <div>
                    {pairs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={p.id === spirit}
                        onClick={() => select(p.id)}
                      >
                        {join(p.id, p.citrus)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              {!book && (
                <label id="request">
                  <span className="caption mono">Notes · optional</span>
                  <textarea
                    className="field"
                    id="notes"
                    maxLength={300}
                    rows={2}
                    value={notes}
                    onChange={(e) => note(e.target.value)}
                    placeholder={c.hint}
                  />
                </label>
              )}
              {canSave && (
                <button type="button" id="usual" aria-pressed={save} onClick={() => setSave(!save)}>
                  <span className="tick" aria-hidden />
                  save as a usual
                </button>
              )}
              <div ref={notice} role="alert">
                {change && (
                  <div className="notice">
                    {change.message}{' '}
                    {change.replacement && (
                      <button
                        type="button"
                        disabled={busy}
                        className="retry"
                        onClick={() => {
                          choose(change.replacement);
                          reject(false);
                          report('');
                        }}
                      >
                        {change.action}
                      </button>
                    )}
                  </div>
                )}
                {missing && !preview && (
                  <p className="notice">
                    {(whiskey ? choices : pairs).length
                      ? 'Choose an available ' + missing + '.'
                      : 'No available alternative.'}
                  </p>
                )}
                {error && !missing && <p className="notice">{error}</p>}
              </div>
            </div>
          )}
        </div>
        {!reference && (
          <div className="foot">
            {preview && <p>Unavailable · preview only</p>}
            <button className="primary" disabled={blocked || busy} type="submit">
              {busy ? 'Sending…' : blocked ? 'unavailable' : preview ? 'preview ticket →' : 'send order →'}
            </button>
          </div>
        )}
      </form>
      {page === 'ticket' && preview && (
        <section className="view" id="ticket">
          <div className="bar">
            <button className="mono" onClick={() => show('order')}>
              ← back
            </button>
          </div>
          <div className="scroll page">
            <Drawing drink={drink} />
            <p className="mono">preview only</p>
            <h1 tabIndex={-1}>ticket for {customer}</h1>
            <p>
              {qty} × {join(c.name, c.by)}
            </p>
            {spirit && <p>{join(spirit, pairs.find((p) => p.id === spirit)?.citrus)}</p>}
            {notes && <p>{notes}</p>}
            <p className="muted">Unavailable. Nothing was sent.</p>
            <Ingredients card={c} ticket />
          </div>
          <div className="foot">
            <button className="primary" onClick={openGallery}>
              back to collection →
            </button>
          </div>
        </section>
      )}
    </>
  );
}
