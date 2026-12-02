'use client';

import { useEffect, useState } from 'react';

const FLAP_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ·.&'$";

type Palette = {
  surface: string;
  tileText: string;
};

export type TileSize = 'sm' | 'md' | 'lg' | 'xl';

const TILE_DIMS: Record<TileSize, { w: number; h: number; fs: number; jpFs: number; gap: number }> = {
  sm: { w: 21, h: 30, fs: 19, jpFs: 15, gap: 2 }, // phone
  md: { w: 28, h: 40, fs: 24, jpFs: 19, gap: 3 }, // tablet two-col selected (compressed board)
  lg: { w: 30, h: 38, fs: 24, jpFs: 19, gap: 3 }, // tablet idle small screen (iPad Air/10th gen landscape)
  xl: { w: 36, h: 50, fs: 31, jpFs: 24, gap: 3 }, // tablet idle large screen (iPad Pro landscape)
};

export function FlapTile({
  char,
  delay = 0,
  palette,
  jp = false,
  tileSize = 'sm',
  fluid = false,
  color,
}: {
  char: string;
  delay?: number;
  palette: Palette;
  jp?: boolean;
  tileSize?: TileSize;
  /** Let the tile shrink/grow to share the row's width (phone boards). */
  fluid?: boolean;
  /** Letter color, when it isn't the board's usual cream. */
  color?: string;
}) {
  const [display, setDisplay] = useState(' ');
  const target = jp ? char || ' ' : (char || ' ').toUpperCase();
  const dims = TILE_DIMS[tileSize];

  useEffect(() => {
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const cycles = 6 + Math.floor(Math.random() * 4);
    const interval = 55;
    timeouts.push(
      setTimeout(() => {
        for (let i = 0; i < cycles; i++) {
          timeouts.push(
            setTimeout(() => {
              setDisplay(FLAP_CHARS[Math.floor(Math.random() * FLAP_CHARS.length)]);
            }, i * interval)
          );
        }
        timeouts.push(setTimeout(() => setDisplay(target), cycles * interval));
      }, delay)
    );
    return () => timeouts.forEach(clearTimeout);
  }, [target, delay]);

  return (
    <div
      style={{
        position: 'relative',
        width: `${dims.w}px`,
        height: `${dims.h}px`,
        // Phone boards: 16 fixed 21px tiles (366px) never truly fit a phone —
        // older iOS Safari shrank them implicitly, newer builds do not, so the
        // rows spill past the board. Make the flexing explicit instead.
        ...(fluid ? { flex: '1 1 0', minWidth: 0, maxWidth: `${dims.w}px` } : { flexShrink: 0 }),
        background: palette.surface,
        color: color ?? palette.tileText,
        fontFamily: jp
          ? "'Noto Serif JP', serif"
          : "'Geist Mono', 'JetBrains Mono', ui-monospace, monospace",
        fontWeight: 700,
        fontSize: jp ? `${dims.jpFs}px` : `${dims.fs}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '2px',
        boxShadow: 'inset 0 -1px 2px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.04)',
        overflow: 'hidden',
      }}
    >
      <span style={{ lineHeight: 1, transform: 'translateY(-1px)' }}>{display}</span>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '50%',
          height: '1px',
          background: 'rgba(0,0,0,0.85)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.06)',
        }}
      />
    </div>
  );
}

export function FlapRow({
  text,
  width = 16,
  startDelay = 0,
  palette,
  jp = false,
  refreshKey = 0,
  tileSize = 'sm',
  fluid = false,
  tint,
}: {
  text: string;
  width?: number;
  startDelay?: number;
  palette: Palette;
  jp?: boolean;
  refreshKey?: number;
  tileSize?: TileSize;
  /** Row fills its container and tiles share the width evenly (phone boards). */
  fluid?: boolean;
  /** Per-tile letter color by index (the barista board's brass count, red 86). */
  tint?: (i: number) => string | undefined;
}) {
  const padded = (text || '').padEnd(width, ' ').slice(0, width);
  const chars = jp ? Array.from(padded) : padded.split('');
  const gap = TILE_DIMS[tileSize].gap;
  return (
    <div
      style={{
        display: 'flex',
        gap: `${gap}px`,
        ...(fluid ? { width: '100%', minWidth: 0, justifyContent: 'center' } : {}),
      }}
    >
      {chars.map((c, i) => (
        <FlapTile
          key={`${refreshKey}-${i}-${c}`}
          char={c}
          delay={startDelay + i * 35}
          palette={palette}
          jp={jp}
          tileSize={tileSize}
          fluid={fluid}
          color={tint?.(i)}
        />
      ))}
    </div>
  );
}
