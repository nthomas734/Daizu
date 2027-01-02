'use client';

import { useEffect, useRef, useState } from 'react';
import { shopNeeds, quantityText, type ShopDrink, type ShopPreview } from '@/lib/tonight-shop';
import './TonightShop.css';

interface Props {
  drinks: ShopDrink[];
  initial: number[];
  onExit: () => void;
}

function request(lines: string, version?: string, signal?: AbortSignal) {
  return fetch('/api/tonight/shop', {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: version ? 'send' : 'preview', lines: JSON.parse(lines), version }),
    signal,
  });
}

export function TonightShop({ drinks, initial, onExit }: Props) {
  const [counts, setCounts] = useState(() => {
    const map = new Map<number, number>();
    for (const id of initial) map.set(id, Math.min(99, (map.get(id) ?? 0) + 1));
    return map;
  });
  const [review, setReview] = useState<{ lines: string; plan?: ShopPreview; error?: 'stock' | 'offline' }>();
  const [retry, setRetry] = useState(0);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(0);
  const busy = useRef(false);
  const menu = new Map(drinks.map((d) => [d.id, d]));
  const selected = [...counts].filter(([id]) => menu.has(id));
  const choices = drinks.filter((d) => !counts.has(d.id));
  const total = selected.reduce((n, [, count]) => n + count, 0);
  const inputs = selected.flatMap(([id, count]) => {
    const drink = menu.get(id)!;
    return drink.lines.map((line) => ({ ...line, count, drink: drink.name }));
  });
  const { needs, have } = shopNeeds(inputs);
  const prep = [...new Set(selected.flatMap(([id]) => menu.get(id)?.batches ?? []))];
  const suggestions = choices.filter((d) => d.quick);
  const lines = JSON.stringify(inputs.map(({ id, amount, have, count }) => ({ id, amount, have, count })));
  const current = review?.lines === lines ? review : undefined;
  const differences = current?.plan?.differences ?? [];
  const toSend = differences.filter((d) => d.add).length;
  const overlaps = differences.filter((d) => d.explanation);
  const checking = needs.length > 0 && !current;

  useEffect(() => {
    if (lines === '[]') return;
    const controller = new AbortController();
    async function check() {
      try {
        const response = await request(lines, undefined, controller.signal);
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 409) setReview({ lines, error: 'stock' });
        else if (response.ok && data.version && Array.isArray(data.differences))
          setReview({ lines, plan: data });
        else throw new Error();
      } catch {
        if (!controller.signal.aborted) setReview({ lines, error: 'offline' });
      }
    }
    void check();
    return () => controller.abort();
  }, [lines, retry]);

  function change(id: number, count: number) {
    if (busy.current) return;
    const next = new Map(counts);
    if (count) next.set(id, count);
    else next.delete(id);
    setCounts(next);
    setReview(undefined);
    setMessage('');
    setSent(0);
  }
  function refresh() {
    setReview(undefined);
    setRetry((r) => r + 1);
  }
  async function send() {
    if (busy.current || !current?.plan || !toSend || sent) return;
    busy.current = true;
    setSending(true);
    setMessage('');
    try {
      const response = await request(lines, current.plan.version);
      if (response.status === 409) {
        setMessage('The list changed. Review the new amounts before sending.');
        refresh();
        return;
      }
      const data = await response.json();
      if (!response.ok || data.added !== toSend) throw new Error();
      setSent(toSend);
    } catch {
      // A lost response may follow a successful commit. Never auto-replay it.
      setMessage('Couldn’t confirm the send. Check the updated list.');
      refresh();
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  const stockChanged = current?.error === 'stock';
  const offline = current?.error === 'offline';
  const exit = sent > 0 || stockChanged || (!checking && !offline && !toSend && total > 0);
  const action = sending
    ? 'Sending…'
    : sent
      ? 'Done'
      : stockChanged
        ? 'Back to drinks'
        : offline
          ? 'Retry Dashi'
          : checking
            ? 'Checking Dashi…'
            : !drinks.length
              ? 'Back to drinks'
              : !total
                ? 'Choose a drink'
                : !toSend
                  ? 'Done'
                  : 'Send ' + toSend + ' item' + (toSend === 1 ? '' : 's') + ' to Dashi';
  return (
    <section className="tonight-shop" aria-label="Tonight's shop">
      <div className="ts-heading">
        Tonight's shop · {total} {total === 1 ? 'drink' : 'drinks'}
      </div>
      <h1>what to pick up</h1>
      <div className="ts-choices">
        {selected.map(([id, count]) => {
          const name = menu.get(id)!.name;
          return (
            <label key={id}>
              {name} × {count}
              <select
                aria-label={'Quantity for ' + name}
                disabled={sending}
                value={count}
                onChange={(e) => change(id, +e.target.value)}
              >
                <option value="0">Remove {name}</option>
                {Array.from({ length: 99 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {name} × {i + 1}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
        {choices.length > 0 && (
          <label className={total ? 'ts-more' : ''}>
            + Drink
            <select
              aria-label="Add drink"
              disabled={sending}
              value=""
              onChange={(e) => change(+e.target.value, 1)}
            >
              <option value="" disabled>
                Choose a drink
              </option>
              {choices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {!total && !!suggestions.length ? (
        <div className="ts-card ts-short">
          <div className="ts-label">One ingredient away</div>
          {suggestions.map((d) => (
            <button type="button" key={d.id} onClick={() => change(d.id, 1)}>
              <span>
                {d.name}
                <small>{[d.quick, ...(d.batches || []).map((n) => 'Make ' + n)].join(' · ')}</small>
              </span>
              <span aria-hidden>+</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="ts-card ts-list">
            <div className="ts-label">To buy</div>
            {needs.map((row) => (
              <div key={row.key} className="ts-row">
                <div>
                  {row.name}
                  <div className="ts-detail">{row.detail}</div>
                </div>
                <div className="ts-quantity">{quantityText(row.quantity)}</div>
              </div>
            ))}
            {!needs.length && (
              <div>{total ? 'No purchases needed.' : 'Choose a drink to start your list.'}</div>
            )}
            {prep.length > 0 && <div className="ts-detail">Prepare {prep.join(', ')}</div>}
          </div>
          <div className="ts-card" aria-live="polite">
            <div className="ts-label">Already on Dashi's list this week</div>
            <div className="ts-pending">
              {checking
                ? 'Checking Dashi…'
                : stockChanged
                  ? 'Your cabinet changed. Reopen the shop to refresh it.'
                  : offline
                    ? 'Couldn’t check Dashi. Try again before sending.'
                    : overlaps.length
                      ? overlaps
                          .map((o) =>
                            sent ? o.explanation.replace('Daizu adds ', 'Daizu added ') : o.explanation,
                          )
                          .join(' ')
                      : 'No matching items.'}
            </div>
          </div>
          <div className="ts-card">
            <div className="ts-label">You have</div>
            <div className="ts-have">{have.join(', ') || '—'}</div>
          </div>
        </>
      )}
      <div style={{ marginTop: 'auto' }} />
      <button
        type="button"
        disabled={sending || checking || (!total && choices.length > 0)}
        onClick={exit || !drinks.length ? onExit : offline ? refresh : send}
      >
        {action}
      </button>
      <div role="status" className="ts-note">
        {sent
          ? 'Sent ' + sent + ' item' + (sent === 1 ? '' : 's') + ' to Dashi.'
          : message ||
            (overlaps.some((o) => o.uncertain)
              ? 'Items with unclear Dashi amounts are skipped.'
              : 'Nothing is sent until you tap.')}
      </div>
    </section>
  );
}
