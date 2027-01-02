import type { Step } from './Board';
import { validSelection } from './project';

// Only retain navigation in this tab. Reload stock and recipes on return.
const key = 'daizu-last-board';
export function rememberStep(id: number, step: Step | null) {
  try {
    if (step) sessionStorage.setItem(key, JSON.stringify({ id: String(id), step }));
  } catch {}
}
export function readStep(id: string | null): Step | null {
  if (!id || !/^\d+$/.test(id)) return null;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (saved?.id !== id) return null;
    const s = saved.step;
    if (
      ['cafe', 'bar'].includes(s.side) &&
      [null, 'spirit', 'taste', 'beer', 'wine', 'list'].includes(s.by) &&
      Number.isSafeInteger(s.page) &&
      s.page >= 0 &&
      typeof s.all === 'boolean' &&
      Array.isArray(s.sel) &&
      s.sel.length <= 2 &&
      s.sel.every(validSelection)
    )
      return s;
  } catch {}
  return null;
}
