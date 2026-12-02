'use client';

// DEV ONLY. Demo / Worst case / Empty / One / Huge, bottom-center above the
// hub's tab bar. Rendered from app/layout.tsx only when NODE_ENV is not
// production. The choice lives in ?data= (so a reload keeps it) and in a
// cookie (so tab switches, which rewrite the URL, and the 4s polls keep it).

import { useEffect, useState } from 'react';

const MODES = [
  ['live', 'Live'],
  ['demo', 'Demo data'],
  ['worst', 'Worst case'],
  ['empty', 'Empty'],
  ['one', 'One'],
  ['huge', 'Huge'],
] as const;
const COOKIE = 'daizu_dev_data';

function readCookie(): string | null {
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}
function writeCookie(v: string) {
  document.cookie = v === 'live' ? `${COOKIE}=; path=/; max-age=0` : `${COOKIE}=${v}; path=/; max-age=86400`;
}

export function DevDataToggle() {
  const [mode, setMode] = useState<string>('live');
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('data');
    if (q) writeCookie(q);
    setMode(q ?? readCookie() ?? 'live');
  }, []);
  const pick = (v: string) => {
    writeCookie(v);
    const u = new URL(window.location.href);
    if (v === 'live') u.searchParams.delete('data');
    else u.searchParams.set('data', v);
    window.location.replace(u.toString());
  };
  return (
    <div
      data-dev-toggle
      style={{
        position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))', zIndex: 10000,
        display: 'flex', gap: 2, padding: 3, borderRadius: 999, background: '#e5e5e5', boxShadow: '0 1px 4px rgba(0,0,0,.25)',
        font: '11px -apple-system, system-ui, sans-serif', maxWidth: 'calc(100vw - 16px)', overflowX: 'auto',
      }}
    >
      {MODES.map(([v, label]) => (
        <button
          key={v}
          onClick={() => pick(v)}
          style={{
            border: 'none', borderRadius: 999, padding: '5px 9px', cursor: 'pointer', whiteSpace: 'nowrap', font: 'inherit',
            background: mode === v ? '#fff' : 'transparent', color: '#222', boxShadow: mode === v ? '0 1px 2px rgba(0,0,0,.2)' : 'none',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
