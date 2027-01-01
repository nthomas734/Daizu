'use client';
import { useState, useEffect, useRef, type FormEvent } from 'react';
import type { Choice, Step } from './Board';
import { RecipeArt } from './RecipeArt';
import { availablePairs, reviewPour, tonight, type OrderRecipe } from './ordering';
import { Art } from '../GlassIcon';
import { currentEndpoint } from '@/lib/push';
import { HIGHBALL_SPIRITS, STRENGTH_LEVELS, type ServiceMenu, type Favorite } from '@/lib/menu';

// Menu drawings only. The catalog and its ingredients come from the server.
const cups: Record<string, string> = {
  AFFOGATO: 'affogato',
  'CAFE BOMBON': 'CORTADO',
  SHAKERATO: 'coupe',
  BICERIN: 'CORTADO',
  PICCOLO: 'CORTADO',
  MAGIC: 'FLAT WHITE',
  LUNGO: 'AMERICANO',
  'CON PANNA': 'CAPPUCCINO',
  'ESPRESSO ON ICE': 'rocks',
};
export function SpecialCard({
  choice,
  guest,
  menu,
  step,
  pick,
  sent,
  refresh,
}: {
  choice: Choice;
  guest: boolean;
  menu: ServiceMenu;
  step: Step | null;
  pick: (c: Choice | null) => void;
  refresh: () => void;
  sent: (id: number) => void;
}) {
  const { item, surprise } = choice;
  const special = 'kind' in item ? item : null;
  const recipe: OrderRecipe | null = special?.kind === 'recipe' ? special : null;
  const pour = special && special.kind !== 'recipe' ? special : null;
  const side = recipe?.side || 'bar';
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [strength, setStrength] = useState('standard');
  const [qty, setQty] = useState(1);
  const [temp, setTemp] = useState(
    recipe?.temp === 'both' ? step?.sel.find(([a]) => a === 'temp')?.[1] || 'hot' : recipe?.temp,
  );
  const milks = ['whole', 'oat'].filter((m) => !menu.milks.includes(m));
  const [milk, setMilk] = useState(recipe?.milk ? milks[0] : null);
  const highball = !special && item.name === 'HOUSE HIGHBALL';
  const pairs = availablePairs(menu, HIGHBALL_SPIRITS);
  const [spirit, setSpirit] = useState<string | null>(highball ? pairs[0]?.id ?? null : null);
  const lostPair = highball && !pairs.some((s) => s.id === spirit);
  const [fav, setFav] = useState(false);
  const [usuals, setUsuals] = useState<Favorite[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rejected, setRejected] = useState(false);
  const notice = useRef<HTMLDivElement>(null);
  // The card holds its original choice through polling. A featured recipe
  // can be outside rotation, even on the household board.
  const current = recipe && (step ? menu.recipes : tonight(menu, guest)).find((d) => d.id === recipe.id);
  const change = recipe ? reviewPour(recipe, current || undefined, menu.ingredients, rejected, guest) : null;
  const unavailable = pour
    ? !menu.pours.some((p) => p.id === pour.id && p.kind === pour.kind && p.qty > 0)
    : recipe ? !!change : lostPair || menu.off.includes(item.name);
  const other = menu.recipes.filter((d) => d.side === side && d.id !== recipe?.id);
  useEffect(() => {
    if (change || lostPair || error) notice.current?.scrollIntoView({ block: 'center' });
  }, [change?.message, change?.action, lostPair, error]);
  const key = guest ? 'daizu-visitor-name' : 'daizu-name';
  useEffect(() => {
    try {
      setName((guest ? sessionStorage : localStorage).getItem(key) || '');
    } catch {}
    if (!guest)
      fetch('/api/favorites')
        .then((r) => r.json())
        .then((d) =>
          setUsuals(
            (d.favorites || []).filter(
              (x: Favorite) =>
                x.drink === item.name &&
                !!x.customer &&
                x.customer.trim().toLowerCase() === localStorage.getItem(key)?.trim().toLowerCase(),
            ),
          ),
        )
        .catch(() => {});
  }, [key, guest, item.name]);
  async function send(e: FormEvent) {
    e.preventDefault();
    if (busy || unavailable) return;
    setBusy(true);
    setError('');
    try {
      const customer = name.trim() || (guest ? '' : 'Dez');
      if (!customer) {
        setError('Enter your first name.');
        return;
      }
      try {
        (guest ? sessionStorage : localStorage).setItem(key, customer);
      } catch {}
      const r = await fetch(guest ? '/api/guest' : '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          drink: item.name,
          category: side,
          special: special ? { kind: special.kind, id: special.id, selection: recipe?.selection } : null,
          quantity: qty,
          strength: recipe ? 'standard' : strength,
          spirit,
          temp,
          milk,
          customer,
          notes,
          saveAsFav: fav,
          pushEndpoint: guest ? null : await currentEndpoint(),
        }),
      });
      if (r.status === 409) {
        refresh();
        if (recipe) setRejected(true);
        else setError('That drink is no longer available.');
        return;
      }
      if (!r.ok) {
        setError(
          r.status === 403
              ? 'The bar is closed.'
              : 'Couldn’t send your order. Please try again.',
        );
        return;
      }
      const data = await r.json();
      sent(guest ? data.id : data.order.id);
    } catch {
      setError('Couldn’t send your order. Check your connection.');
    } finally {
      setBusy(false);
    }
  }
  function pills(
    label: string,
    options: readonly { id: string; note?: string }[],
    active?: string | null,
    select?: (x: string) => void,
  ) {
    return (
      <div className="sec">
        <p className="mini">{label}</p>
        <div className="pills">
          {options.map((x) => (
            <button
              key={x.id}
              type="button"
              className={'pill' + (x.id === active ? ' on' : '')}
              aria-pressed={x.id === active}
              onClick={() => select?.(x.id)}
            >
              {x.id}
              {x.note && <small>{x.note}</small>}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div data-finish="oxblood">
      <style>{`html,body{overflow:hidden;overscroll-behavior:none;height:100%}body{min-height:0!important;position:fixed;inset:0;height:100dvh}`}</style>
      <div id="dez" className={'cardFrame pal-' + side + (recipe ? '2' : '')}>
        <form className="cust" onSubmit={send}>
          <button type="button" className="backbtn" onClick={() => pick(null)}>
            ← back
          </button>
          <div className="drinkTitle">
            <div>
              {!pour && (
                <p className="mini" style={{ margin: 0 }}>
                  customizing
                </p>
              )}
              <h2>{pour ? item.name : item.name.toLowerCase()}</h2>
              {!recipe && (
                <p className="cnote">
                  {pour
                    ? [pour.kind === 'beer' ? 'one beer' : 'one glass', pour.note].filter(Boolean).join(' · ')
                    : 'note' in item
                      ? item.note
                      : ''}
                </p>
              )}
            </div>
            {recipe?.side === 'bar' ? <RecipeArt recipe={recipe} /> : <Art
              name={
                recipe?.side === 'cafe'
                  ? cups[item.name] ||
                    (temp === 'iced' ? 'highball' : recipe.milk ? 'LATTE' : recipe.glass || 'ESPRESSO')
                  : pour?.kind || recipe?.glass || item.name
              }
            />}
            {recipe && (
              <>
                <p className="blurb">{recipe.blurb}</p>
                {!guest && <p className="cnote">{recipe.ingredients.map((i) => i.name).join(' · ')}</p>}
              </>
            )}
            {surprise && other.length > 0 && (
              <button
                type="button"
                className="again"
                onClick={() =>
                  pick({ item: other[Math.floor(Math.random() * other.length)], surprise: true })
                }
              >
                another one →
              </button>
            )}
          </div>
          {usuals.map((u) => (
            <button
              type="button"
              className="usual"
              key={u.id}
              onClick={() => {
                setName(u.customer);
                setNotes(u.notes || '');
                setQty(pour ? 1 : u.quantity || 1);
                if (!recipe) setStrength(u.strength || 'standard');
                if (highball && u.spirit) setSpirit(u.spirit);
                if (recipe?.milk && u.milk && milks.includes(u.milk)) setMilk(u.milk);
                if (recipe?.temp === 'both') setTemp(u.temp);
              }}
            >
              {u.customer} · {u.label}
            </button>
          ))}
          <div className="sec">
            <label className="mini" htmlFor="name">
              name
            </label>
            <input
              id="name"
              className="field"
              value={name}
              maxLength={40}
              required={guest}
              placeholder={guest ? 'Your first name' : 'Dez'}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          {recipe?.temp === 'both' && pills('temperature', [{ id: 'hot' }, { id: 'iced' }], temp, setTemp)}
          {recipe?.milk &&
            pills(
              'milk',
              milks.map((id) => ({ id })),
              milk,
              setMilk,
            )}
          {highball && pairs.length > 0 && pills('spirit and citrus',
            pairs.map((s) => ({ id: s.id, note: '+ ' + s.citrus })), spirit,
            (id) => { setSpirit(id); setError(''); })}
          {lostPair && <p role="alert">{pairs.length ? 'Choose another spirit and citrus.' : 'No available alternative.'}</p>}
          {side === 'bar' && !pour && (
            <>
              {!recipe && pills('strength', STRENGTH_LEVELS, strength, setStrength)}
              <div className="sec">
                <p className="mini">quantity</p>
                <div className="qty">
                  <button
                    type="button"
                    disabled={qty === 1}
                    aria-label="one fewer"
                    onClick={() => setQty(qty - 1)}
                  >
                    −
                  </button>
                  <b>{qty}</b>
                  <button
                    type="button"
                    disabled={qty === 4}
                    aria-label="one more"
                    onClick={() => setQty(qty + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </>
          )}
          <div className="sec">
            <label className="mini" htmlFor="notes">
              notes
            </label>
            <textarea
              id="notes"
              className="field"
              maxLength={300}
              placeholder={pour ? 'anything else?' : recipe?.side === 'cafe' ? 'less ice' : 'big cube please'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          {!guest && (
            <button
              type="button"
              className={'usual' + (fav ? ' on' : '')}
              aria-pressed={fav}
              onClick={() => setFav(!fav)}
            >
              <span>{fav ? '✓' : ''}</span>save as a usual
            </button>
          )}
          <div ref={notice}>
            {change && (
              <div className="sec" role="alert">
                <p>{change.message}</p>
                {change.replacement && <button type="button" className="pill" disabled={busy}
                  onClick={() => {
                    pick({ ...choice, item: change.replacement });
                    setRejected(false);
                    setError('');
                  }}>{change.action}</button>}
              </div>
            )}
            {error && !lostPair && <p role="alert">{error}</p>}
          </div>
          <button className="send" disabled={busy || unavailable}>
            {busy ? 'Sending…' : unavailable ? (pour ? 'sold out' : 'unavailable') : 'send order →'}
          </button>
        </form>
      </div>
    </div>
  );
}
