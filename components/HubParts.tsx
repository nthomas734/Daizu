'use client';

import { ReactNode } from 'react';

// The barista hub sits on the menu's green (COLORS.cafe.bg). Text that lands
// straight on the green, rather than on a card, uses these.
export const ON_GREEN = {
  text: '#F5EDE0',
  dim: 'rgba(245,237,224,0.62)',
  line: 'rgba(245,237,224,0.12)',
  /** The menu's red is too dark to read on green; this is its light cousin. */
  red: '#F0A093',
};

/** A section heading on the green: serif title, a quiet note beside it, an optional action on the right. */
export function Heading({ children, note, right }: { children: ReactNode; note?: ReactNode; right?: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', margin: '0 0 12px' }}>
      <p style={{ margin: 0, minWidth: 0, color: ON_GREEN.text, lineHeight: 1.3 }}>
        <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 300, fontSize: '21px', letterSpacing: '-0.01em', marginRight: '8px' }}>{children}</span>
        {note && <span style={{ fontFamily: "'Manrope', sans-serif", fontSize: '12.5px', color: ON_GREEN.dim }}>{note}</span>}
      </p>
      {right}
    </div>
  );
}
