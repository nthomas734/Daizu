import { Art } from '../GlassIcon';
import cocktails from '../cocktail-art.json';
import drawings from '../art.json';
import type { OrderRecipe } from './ordering';

// Some cards specify a method drawing without specifying a serving glass.
// Guests only have the public labels. Never render SVG supplied by the API.
export function RecipeArt({
  recipe,
  size,
  color = 'currentColor',
}: {
  recipe: OrderRecipe;
  size?: number;
  color?: string;
}) {
  let key = recipe.icon || recipe.glass;
  if (Object.hasOwn(cocktails, key)) return <Art name={'serve:' + key} size={size} color={color} />;
  if (recipe.glass === 'unspecified' && !Object.hasOwn(drawings, key)) {
    if (/\bdrip\b/i.test(recipe.board_name)) key = 'drip';
    if (/\bshake(n)?\b/i.test(recipe.board_name)) key = 'shaken';
  }
  return <Art name={Object.hasOwn(drawings, key) ? key : recipe.glass} size={size} color={color} />;
}
