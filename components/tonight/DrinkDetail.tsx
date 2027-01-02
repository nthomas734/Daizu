import { useState } from 'react';
import { method, planName, type Plan, type Person, type Stock, type HistoryRow } from '@/lib/tonight';
import { asksOpening, checkRequest, openingRange } from '@/lib/bottle-check';

function amount(value: string, role: string) {
  if (!value) return role === 'pour' ? '' : role;
  // Only format exact common fractions for the compact menu. The archive,
  // prep instructions and shopping arithmetic use the original measurements.
  return value.replace(
    /^0\.(25|5|75) oz[.]?$/i,
    (_, f) => (({ '25': '¼', '5': '½', '75': '¾' }) as Record<string, string>)[f] + ' oz',
  );
}
type Props = {
  plan: Plan;
  person: Person;
  history: HistoryRow[];
  dinner: string | null;
  record: (row: HistoryRow) => void;
  changed: (item: Stock) => void;
  reload: () => Promise<void>;
  shop: () => void;
};
export function DrinkDetail({ plan, person, history, dinner, record, changed, reload, shop }: Props) {
  const { drink, lines, batches, missing } = plan;
  const swaps = lines.filter((x) => x.swap);
  const mine = history.find((h) => h.drink_id === drink.id && h.person === person) ?? {
    person,
    drink_id: drink.id,
    made_count: 0,
    favourite: false,
  };
  const other = person === 'Nathan' ? 'Dez' : 'Nathan';
  const count = history.find((h) => h.drink_id === drink.id && h.person === other)?.made_count ?? 0;
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const [retry, refresh] = useState(false);
  async function save(action: 'made' | 'favourite' | 'batch', batch?: Stock) {
    if (busy) return;
    setBusy(true);
    fail('');
    try {
      const res = await fetch(batch ? '/api/tonight/check' : '/api/tonight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          batch ? checkRequest(batch, 'have', asksOpening(batch) ? 'week' : null) : { ...mine, action },
        ),
      });
      if (!res.ok || res.redirected) throw Error();
      const data = await res.json();
      if (batch) changed(data.ingredient);
      else record(data);
    } catch {
      fail('Couldn’t confirm the change. Refresh before trying again.');
      refresh(true);
    } finally {
      setBusy(false);
    }
  }
  const book = drink.source_book?.startsWith('Meehan') ? 'Meehan’s' : drink.source_book;
  const title = planName(plan);
  return (
    <>
      <div className="tn-kicker">Secret menu{book ? ' · ' + book : ''}</div>
      <h1>{title.toLowerCase()}</h1>
      <div className="tn-tags">
        <span>{method(drink)}</span>
        {plan.moods[0] && <span>{plan.moods[0]}</span>}
        {!!swaps.length && (
          <span className="tn-gold">
            {swaps.length} stand-in{swaps.length > 1 ? 's' : ''}
          </span>
        )}
        {!plan.ready && <span className="tn-gold">{plan.state}</span>}
      </div>
      <div className="tn-card tn-lines">
        {lines.map(({ line, item, role, swap }, index) => {
          const label =
            item.bottle ||
            (/juice$/i.test(line.name) && item.group_name === 'Fresh' ? item.name + ' juice' : item.name);
          return (
            <div key={index}>
              <div>
                {label}
                {openingRange(item) === 'longer' && <small>Use soon. Opened over a month ago.</small>}
                {swap && role !== 'pour' && (
                  <small>
                    Stand-in for {swap.for.toLowerCase()}. {swap.note}
                  </small>
                )}
                {missing.some((i) => i.id === item.id) && (
                  <small>{item.needs_check ? 'Check the cabinet' : 'Missing'}</small>
                )}
              </div>
              <span>{amount(line.amount, role)}</span>
            </div>
          );
        })}
      </div>
      {swaps.map(
        ({ item, role, swap }) =>
          role === 'pour' &&
          swap && (
            <div key={swap.for} className="tn-card tn-accent">
              <div className="tn-tags">
                <span className="tn-gold">Stand-in</span>
              </div>
              <div className="tn-copy">
                The book asks for {swap.for}. Use {item.name} instead. {swap.note}
              </div>
            </div>
          ),
      )}
      {batches.map((item) => (
        <div key={item.id} className="tn-card">
          <div className="tn-title">make {item.name.toLowerCase()}</div>
          {item.prep?.map((step, k) => (
            <div className="tn-copy" key={k}>
              {step}
            </div>
          ))}
          <button className="tn-action" disabled={busy || retry} onClick={() => save('batch', item)}>
            Mark batch ready
          </button>
        </div>
      ))}
      {!!missing.length && (
        <button className="tn-row tn-see" onClick={shop}>
          <span>{missing.map((i) => i.name).join(', ')}</span>
          <span className="tn-sub">See shop</span>
        </button>
      )}
      {dinner && plan.ready && (
        <div className="tn-copy">
          Good {plan.moods.includes('Bright') || plan.moods.includes('Bubbly') ? 'before' : 'after'} tonight’s
          dinner on Dashi · {dinner}.
        </div>
      )}
      <div className="tn-spacer" />
      {error && (
        <div role="alert">
          {error}{' '}
          <button
            className="tn-action"
            onClick={async () => {
              await reload();
              refresh(false);
              fail('');
            }}
          >
            Refresh
          </button>
        </div>
      )}
      <div className="tn-actions">
        <button className="tn-action" disabled={busy || retry} onClick={() => save('made')}>
          Made it
        </button>
        <button
          className="tn-action"
          disabled={busy || retry}
          aria-pressed={mine.favourite}
          onClick={() => save('favourite')}
        >
          {person}’s favourite
        </button>
      </div>
      <div role="status" className="tn-history">
        {mine.made_count
          ? `Made ${mine.made_count} time${mine.made_count === 1 ? '' : 's'}.`
          : 'No pours recorded yet.'}{' '}
        {count
          ? `${other} tried it ${count === 1 ? 'once' : count + ' times'}.`
          : `${other} has not tried it.`}
      </div>
    </>
  );
}
