import { GlassType } from '@/lib/menu';
import cocktails from './cocktail-art.json';
// House tap targets are keyed by the existing board IDs.
const houseArt: Record<string,string> = {
  'OLD FASHIONED':'low-cube-peel', 'GIN & TONIC':'tall-wheel-highball',
  DAIQUIRI:'coupe-wheel', 'ESPRESSO TINI':'coupe-beans', 'GOLD COAST':'coupe-foam',
  'GARDEN MULE':'tall-berryMint-highball', NEGRONI:'low-cube-peel', 'HOUSE HIGHBALL':'tall-club-highball'
};
import drawings from './art.json';

// Only checked-in SVG paths are rendered. Drink names select a key, never markup.
export function Art({ name, size, color = 'currentColor' }: { name: string; size?: number; color?: string }) {
  const key = Object.hasOwn(houseArt, name) ? houseArt[name]
    : name.startsWith('serve:') ? name.slice(6) : '';
  const svg = Object.hasOwn(cocktails, key) ? cocktails[key as keyof typeof cocktails]
    : Object.hasOwn(drawings, name) ? drawings[name as keyof typeof drawings] : null;
  if (!svg) return null;
  return (
    <span
      aria-hidden
      className={size ? 'daizu-art sized' : 'daizu-art'}
      style={{ display: 'inline-flex', flexShrink: 0, color, width: size, height: size, maxWidth: '100%' }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
export function GlassIcon({
  type,
  size = 22,
  color,
}: {
  type: GlassType;
  size?: number;
  color: string;
  stroke?: number;
}) {
  return <Art name={type} size={size} color={color} />;
}
