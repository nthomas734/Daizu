// Explicit boundary between personal library preferences and temporary UI/preview state.
const sets = ['stock', 'disabled', 'wines', 'aside', 'keep'];
const fields = [...sets, 'votes', 'rule', 'scope', 'confirm', 'versions', 'drafts', 'night', 'live'];

export function hydrate(defaults, { state = {}, listed = [], data }) {
  const known = new Set(data.stock.map((s) => s.name));
  for (const key of fields) {
    const value = state?.[key];
    if (value == null) continue;
    if (sets.includes(key)) defaults[key] = new Set(value);
    else if (key === 'rule') defaults.rule = { ...defaults.rule, ...value };
    else defaults[key] = structuredClone(value);
  }
  defaults.listed = new Set(listed.filter((n) => known.has(n)));
  return defaults;
}
export function serialize(s) {
  return structuredClone(Object.fromEntries(fields.map((k) => [k, sets.includes(k) ? [...s[k]] : s[k]])));
}

async function request(path, body) {
  const r = await fetch(path, {
    cache: 'no-store',
    credentials: 'same-origin',
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!r.ok) throw Object.assign(new Error('Request failed'), { status: r.status });
  return r.json();
}

// A quick tab change and reopen must not race a pending write from the prior view.
let pending = Promise.resolve();
export async function readLibrary() {
  await pending;
  const result = await request('/api/library');
  if (result.revision == null || !result.data?.stock || !result.data?.mee) throw Error('Invalid library');
  return result;
}

export function session(snapshot, onFailure) {
  let revision = snapshot.revision,
    failed = false;
  const inventory = ({ stock, disabled, wines }) => ({
    stock: [...stock],
    disabled: [...disabled],
    wines: [...wines],
  });
  let previous = inventory(
    hydrate(
      {
        stock: new Set(snapshot.data.stock.filter((i) => i.on_hand).map((i) => i.name)),
        disabled: new Set(),
        wines: new Set(snapshot.data.wines.map((_, i) => i)),
      },
      snapshot,
    ),
  );
  const save = async (state) => {
    const result = await request('/api/library', { revision, state, previous });
    if (result.revision == null) throw Error('Missing revision');
    revision = result.revision;
    previous = inventory(state);
  };
  function enqueue(job) {
    pending = pending.then(async () => {
      if (failed) return;
      try {
        await job(save);
      } catch (error) {
        failed = true;
        onFailure(error);
      }
    });
    return pending;
  }
  function received(names) {
    previous.stock = [...new Set([...previous.stock, ...names])];
  }
  return { enqueue, received, write: (state) => enqueue(() => save(state)) };
}

export async function cabinet(ids) {
  if (ids?.some((id) => !Number.isSafeInteger(id) || id < 1)) throw Error('Unmapped ingredient');
  const r = await request('/api/cabinet', ids ? { ids } : undefined);
  if (!Array.isArray(r.listed) || (ids && !Array.isArray(r.added))) throw Error('Invalid shopping list');
  return r;
}
export async function receiveItems(action, names, undo) {
  const r = await request('/api/library/receive', { action, names, undo });
  if (!Array.isArray(r.listed)) throw Error('Invalid receipt');
  return r;
}
