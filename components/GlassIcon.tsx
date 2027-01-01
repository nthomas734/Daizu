import { GlassType } from '@/lib/menu';
import drawings from './art.json';

// Only checked-in SVG paths are rendered. Drink names select a key, never markup.
export function Art({ name, size, color = 'currentColor' }: { name: string; size?: number; color?: string }) {
  if (!Object.hasOwn(drawings, name)) return null;
  const svg = drawings[name as keyof typeof drawings];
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
