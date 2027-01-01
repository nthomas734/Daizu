'use client';

import { useEffect, useRef, useState } from 'react';
import './fonts.css';
import { mount } from './device';
import { readLibrary } from './session';

const views = [
  'groups',
  'archive',
  'rotation',
  'rules',
  'preps',
  'plan',
  'night',
  'choose',
  'board',
  'guest',
  'dashi',
  'wines',
  'tickets',
  'demo',
  'decisions',
  'draft',
  'fresh',
  'more',
];
const aliases: Record<string, string> = {
  cab: 'cab:0',
  secret: 'cab:0',
  library: 'cab:0',
  stock: 'cab:1',
  shop: 'cab:2',
  compare: 'compare:0',
  coffee: 'coffee:0',
};

export function libraryView(q: URLSearchParams) {
  const route = q.get('view') || q.get('library') || q.get('tab') || '';
  if (route === 'more' && !q.has('view') && !q.has('library')) return '';
  if (Object.hasOwn(aliases, route)) return aliases[route];
  return views.includes(route) ? route : '';
}

type Props = {
  show: (open: boolean) => void;
  exitTab: (tab: 'queue' | 'order' | 'beans' | 'more') => void;
  badge: number;
  initial: string;
  fallback: React.ReactNode;
};

export function Library({ show, exitTab, badge, initial, fallback }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof mount> | null>(null);
  const latest = useRef({ show, exitTab, badge });
  const [load, setLoad] = useState({ initial });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    latest.current = { show, exitTab, badge };
    api.current?.updateBadge(badge);
  }, [show, exitTab, badge]);
  useEffect(() => {
    let alive = true;
    const node = host.current!;
    const root = node.shadowRoot || node.attachShadow({ mode: 'open' });
    setStatus('loading');
    readLibrary()
      .then((snapshot) => {
        if (!alive) return;
        api.current = mount(root, snapshot, {
          show: (open: boolean) => latest.current.show(open),
          exitTab: (tab: Parameters<Props['exitTab']>[0]) => latest.current.exitTab(tab),
          badge: latest.current.badge,
          initial: load.initial,
          reload: (initial: string) => setLoad({ initial }),
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!alive) return;
        root.replaceChildren();
        node.removeAttribute('data-open');
        latest.current.show(false);
        setStatus('error');
      });
    return () => {
      alive = false;
      api.current?.destroy();
      api.current = null;
    };
  }, [load]);
  return (
    <>
      <div ref={host} />
      {status === 'loading' && <p role="status">Loading secret menu…</p>}
      {status === 'error' && (
        <>
          <p role="alert">
            Couldn’t load the recipe library. <button onClick={() => setLoad({ ...load })}>Try again</button>
          </p>
          {fallback}
        </>
      )}
    </>
  );
}
