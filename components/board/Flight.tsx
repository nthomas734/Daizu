'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { BookDrink } from '@/lib/menu';
import { Logo } from '../Logo';
import { FlightArt } from './flight-art';
import { bindFlight } from './flight-motion';
import '../library/fonts.css';
import './flight.css';

function icon(path: string, size = 21) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.45"
      viewBox="0 0 24 24"
    >
      <path d={path} />
    </svg>
  );
}
const arrow = icon('M3 12h17m-6-6 6 6-6 6');
const tiles = icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', 15);
const dice = icon(
  'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM7 7h1v1H7zM12 12h1v1h-1zM16 16h1v1h-1z',
  17,
);
const turn = icon('M12 20V4M6 10l6-6 6 6', 22);
const bean = (
  <span className="mark" aria-hidden>
    <Logo color="currentColor" />
  </span>
);
const label = (d: BookDrink) =>
  (d.flight?.label || d.order_card?.name || d.name).replace('Old Fashioned', 'Old\u00a0Fashioned');

type Props = {
  drinks: BookDrink[];
  back: () => void;
  serve: (drink: BookDrink, from: 'index' | 'cocktails') => void;
  covered: boolean;
  failed: boolean;
  retry: () => void;
  guided: boolean;
};

export function Flight({ drinks, back, serve, covered, failed, retry, guided }: Props) {
  const [index, showIndex] = useState(false);
  const goBack = useRef(back);
  goBack.current = back;
  const root = useRef<HTMLElement>(null);
  const directory = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const selection = useRef<HTMLButtonElement | null>(null);
  // Stock polling replaces the objects. Only re-measure when the actual sequence changes.
  const sequence = JSON.stringify(drinks.map((d) => [d.id, d.name]));
  const count = drinks.length;
  useLayoutEffect(() => {
    if (!count || !root.current) return;
    return bindFlight(
      root.current,
      JSON.parse(sequence).map(([, title]: [number, string]) => title),
    );
  }, [sequence, count]);
  useLayoutEffect(() => {
    if (covered) return;
    const selected = selection.current;
    const target = selected?.isConnected
      ? selected
      : index
        ? directory.current?.querySelector('button')
        : root.current?.querySelector('button');
    target?.focus({ preventScroll: true });
    selection.current = null;
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') exit();
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [covered, index]);
  function exit() {
    if (index) {
      selection.current = trigger.current;
      showIndex(false);
    } else goBack.current();
  }
  function choose(d: BookDrink, target: HTMLButtonElement) {
    selection.current = target;
    serve(d, index ? 'index' : 'cocktails');
  }
  const metrics = {
    '--entries': Math.max(count, 8),
    '--pairs': Math.max(4, Math.ceil(count / 2)),
  } as CSSProperties;
  const retryAction = failed && (
    <button className="refresh" onClick={retry}>
      Couldn’t refresh. Try again
    </button>
  );
  return (
    <main className="flight-view" inert={covered} style={metrics}>
      <section ref={root} className="flight-menu flight" inert={index}>
        <header className="tools">
          <button onClick={back}>
            <span className="left">{arrow}</span>
            {guided ? 'Back' : 'Secret menu'}
          </button>
          {bean}
          <button ref={trigger} disabled={!count} onClick={() => showIndex(true)}>
            {tiles} Index
          </button>
        </header>
        <div className="heading">
          <h1>cocktails</h1>
        </div>
        {retryAction}
        <div className="runner" role="region" tabIndex={0} aria-label="Scroll to browse cocktails">
          {!count && <p className="empty">No cocktails available right now.</p>}
          {Array.from({ length: Math.ceil(count / 2) }, (_, pair) => (
            <div className="sheet" key={pair}>
              {drinks.slice(pair * 2, pair * 2 + 2).map((d) => {
                const note = (d.flight?.menu || d.order_card?.note || d.blurb || '').replace(
                  'Licor 43',
                  'Licor\u00a043',
                );
                const by = d.flight?.by || d.order_card?.by || d.source_bar;
                return (
                  <button
                    className="drink"
                    key={d.id}
                    data-serve={d.id}
                    onClick={(e) => choose(d, e.currentTarget)}
                  >
                    <span className="art">
                      <span className="drawing">
                        <FlightArt drink={d} />
                      </span>
                    </span>
                    <span className="copy">
                      <strong>{label(d)}</strong>
                      {by && <span className="place">{by}</span>}
                      <span className="note">{note}</span>
                      <span className="read">View drink {arrow}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {count > 0 && (
          <nav aria-label="Jump to a drink" className="steps">
            <button data-do="prev" aria-label="Previous drinks">
              {turn}
            </button>
            <div className="rail" style={{ maxWidth: Math.min(count, 8) * 66.25 }}>
              <div className="track" style={{ width: Math.max(100, count * 12.5) + '%' }}>
                {drinks.map((d, i) => (
                  <button key={d.id} data-at={i} aria-label={'Show ' + label(d)}>
                    <span>
                      <FlightArt drink={d} ink />
                    </span>
                    <span className="lit">
                      <FlightArt drink={d} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <button data-do="next" aria-label="Next drinks">
              {turn}
            </button>
          </nav>
        )}
        <p className="sr" role="status" />
      </section>
      {index && (
        <section className="directory" ref={directory}>
          <header className="tools">
            <button onClick={exit}>
              <span className="left">{arrow}</span>Back
            </button>
            {bean}
            <button
              disabled={!count}
              onClick={(e) => choose(drinks[Math.floor(Math.random() * count)], e.currentTarget)}
            >
              {dice}Surprise me
            </button>
          </header>
          <div className="heading">
            <h1>index</h1>
          </div>
          {retryAction}
          <div className="index-list">
            {!count && <p className="empty">No cocktails available right now.</p>}
            {drinks.map((d) => (
              <button className="pick" key={d.id} onClick={(e) => choose(d, e.currentTarget)}>
                <FlightArt drink={d} ink />
                <span>
                  <strong>{label(d)}</strong>
                  <span className="place">{d.flight?.short || d.flight?.by || d.source_bar}</span>
                </span>
                {arrow}
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
