import { useEffect, useState } from 'react';
import { HIGHBALL_SPIRITS } from '@/lib/menu';

// The regular order form and maker POS live outside the board's service poll.
export function useHighball(active: boolean) {
  const [pairs, setPairs] = useState<string[] | null>(null);
  const [choice, setChoice] = useState('');
  useEffect(() => {
    if (!active) return;
    let current = true;
    async function check() {
      try {
        const r = await fetch('/api/service?pairs', { cache: 'no-store' });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (current) setPairs(data.pairs || []);
      } catch {
        if (current) setPairs([]);
      }
    }
    check();
    const interval = setInterval(check, 15000);
    return () => {
      current = false;
      clearInterval(interval);
    };
  }, [active]);
  const spirits = HIGHBALL_SPIRITS.filter((s) => pairs?.includes(s.id));
  const spirit = choice || spirits[0]?.id || '';
  const lostPair = active && !spirits.some((s) => s.id === spirit);
  const message = lostPair
    ? pairs == null
      ? 'Checking stock…'
      : spirits.length
        ? 'Choose an available spirit and citrus.'
        : 'No spirit and citrus pair is available.'
    : '';
  return { spirit, setSpirit: setChoice, spirits, lostPair, message };
}
