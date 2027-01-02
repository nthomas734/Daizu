'use client';

import { useEffect, useRef, useState } from 'react';
import {
  asksOpening,
  checkGroup,
  checkRequest,
  impactCopy,
  lastChecked,
  openingRange,
  openings,
  type Answer,
  type Bottle,
  type Opening,
} from '@/lib/bottle-check';
import styles from './CabinetCheck.module.css';

type Item = Bottle & { impact: number };
type Props = {
  items: Item[];
  onChange: (updated: Bottle) => void;
  onExit: () => void;
};

// The parent owns the viewport, scrolling and safe-area padding. Keep this
// pass in its original order even as each save re-sorts the parent's stock.
export function CabinetCheck({ items, onChange, onExit }: Props) {
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  useEffect(() => {
    if (!order.length && items.length) setOrder(items.map((i) => i.id));
  }, [order, items]);
  const [index, setIndex] = useState(0);
  const byId = new Map(items.map((i) => [i.id, i]));
  const remaining = order.slice(index).flatMap((id) => byId.get(id) ?? []);
  const [item, ...next] = remaining;
  const position = order.indexOf(item?.id) + 1;

  if (!item)
    return (
      <div className={styles.screen}>
        <div className={styles.header}>CABINET CHECK</div>
        <h1>nothing to check</h1>
        <button type="button" className={styles.primary} onClick={onExit}>
          DONE
        </button>
      </div>
    );

  return (
    <Step
      key={item.id}
      item={item}
      position={position}
      total={order.length}
      next={next
        .slice(0, 2)
        .map((i) => displayName(i.name))
        .join(', ')}
      onChange={onChange}
      advance={() => (next.length ? setIndex(position) : onExit())}
    />
  );
}

// Keep brand names as entered, with the generic labels from the check screen.
function displayName(name: string) {
  return /^(?:(?:sweet|dry|blanc|bianco|red|white|dark|aged|light|gold|spiced) )?(?:vermouth|rum)$/i.test(
    name,
  )
    ? name.toLowerCase()
    : name;
}

function Step({
  item,
  position,
  total,
  next,
  onChange,
  advance,
}: {
  item: Item;
  position: number;
  total: number;
  next: string;
  onChange: Props['onChange'];
  advance: () => void;
}) {
  const top = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  // Keep the same stock snapshot for both taps, including any failed retry.
  const [bottle, setBottle] = useState<Bottle>(item);
  const [opening, setOpening] = useState(() => openingRange(item));
  const perishable = asksOpening(bottle);
  const status = !bottle.on_hand
    ? 'Daizu thinks you’re out of this.'
    : bottle.level === 'low'
      ? 'Daizu thinks you’re running low.'
      : 'Daizu thinks you have this.';

  useEffect(() => {
    if (position > 1) {
      top.current?.focus({ preventScroll: true });
      // Return the parent's scroller to its padded start, even after a long label.
      let parent = top.current?.parentElement;
      while (parent && !/auto|scroll/.test(getComputedStyle(parent).overflowY)) parent = parent.parentElement;
      if (parent) parent.scrollTop = 0;
      else window.scrollTo(0, 0);
    }
  }, [position]);

  async function choose(choice: Answer | null, when: Opening | null) {
    if (busy.current) return;
    setMessage('');
    setAnswer(choice);
    setOpening(choice === 'gone' ? null : when);
    if (!choice || (choice !== 'gone' && perishable && !when)) return;

    busy.current = true;
    setSaving(true);
    let saved: Bottle;
    try {
      const res = await fetch('/api/tonight/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(checkRequest(bottle, choice, when)),
        cache: 'no-store',
        signal: AbortSignal.timeout(15000),
      });
      if (res.redirected || res.status === 401) {
        setMessage('Sign in again to save this check.');
        return;
      }
      const data = await res.json();
      if (res.status === 409) {
        if (data.ingredient?.id === bottle.id) {
          setBottle(data.ingredient);
          setAnswer(null);
          setOpening(openingRange(data.ingredient));
          setMessage('Stock changed. Check this bottle again.');
        } else setMessage('Stock changed. Refresh the cabinet.');
        return;
      }
      if (!res.ok || data.ingredient?.id !== bottle.id || !data.ingredient.checked_at) throw Error();
      saved = data.ingredient;
    } catch {
      setMessage('Couldn’t save the check. Try again.');
      return;
    } finally {
      setSaving(false);
      busy.current = false;
    }
    onChange(saved);
    advance();
  }

  function action(value: Answer, label: string) {
    return (
      <button
        type="button"
        className={value === 'have' ? styles.primary : styles.secondary}
        aria-pressed={answer === value}
        disabled={saving}
        onClick={() => choose(value, opening)}
      >
        {saving && answer === value ? 'SAVING…' : label}
      </button>
    );
  }

  return (
    <div className={styles.screen} ref={top} tabIndex={-1} aria-busy={saving}>
      <div className={styles.header}>
        <span>CABINET CHECK</span>
        <span>
          {position} OF {total}
        </span>
      </div>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="Cabinet check"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={position}
      >
        <div style={{ width: Math.round((100 * position) / total) + '%' }} />
      </div>
      <h1>still have it?</h1>
      <div className={styles.card} aria-live="polite" aria-atomic="true">
        <div className={styles.label}>{checkGroup(bottle)}</div>
        <div className={styles.name}>{displayName(bottle.name)}</div>
        <div className={styles.copy}>{status + ' ' + impactCopy(item.impact)}</div>
        <div className={styles.tags}>
          <span>LAST CHECKED · {lastChecked(bottle.checked_at)}</span>
          {perishable && <span>KEEPS IN FRIDGE</span>}
        </div>
      </div>
      <div className={styles.actions}>
        {action('have', 'YES, HAVE IT')}
        <div>
          {action('low', 'RUNNING LOW')}
          {action('gone', 'GONE')}
        </div>
      </div>
      {perishable && (
        <div className={styles.opened} role="group" aria-label="When did you open it?">
          <div className={styles.label}>IF YES · WHEN DID YOU OPEN IT?</div>
          <div className={styles.dates}>
            {(Object.keys(openings) as Opening[]).map((key) => (
              <button
                type="button"
                key={key}
                disabled={saving}
                aria-pressed={opening === key}
                onClick={() => choose(answer === 'gone' ? null : answer, key)}
              >
                {openings[key]}
              </button>
            ))}
          </div>
          <div className={styles.help} role="status">
            {answer && answer !== 'gone' && !opening
              ? 'Choose when you opened it to continue.'
              : 'Only vermouths and syrups ask this. It is the whole bottle tracker.'}
          </div>
        </div>
      )}
      {message && <div role="alert">{message}</div>}
      <div className={styles.footer}>
        <span>{next ? 'Next: ' + next : 'Last one'}</span>
        <button type="button" disabled={saving} onClick={advance}>
          Skip
        </button>
      </div>
    </div>
  );
}
