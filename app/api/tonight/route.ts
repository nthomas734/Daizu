import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE, hasSession } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { readService } from '@/lib/service-server';

const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
const allowed = (req: NextRequest) => hasSession(req.cookies.get(AUTH_COOKIE)?.value);

// A missing dinner or an unavailable Dashi must never block a stock check.
async function dinner() {
  const db = supabaseAdmin();
  const day = new Date(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date()) + 'T00:00:00Z',
  );
  const dow = day.getUTCDay();
  day.setUTCDate(day.getUTCDate() - dow);
  const { data: week } = await db
    .from('dashi_menu_weeks')
    .select('id')
    .eq('week_start', day.toISOString().slice(0, 10))
    .maybeSingle();
  if (!week) return null;
  const { data: meal } = await db
    .from('dashi_menu_days')
    .select('kind,title,recipe_id,diners')
    .eq('week_id', week.id)
    .eq('day_of_week', dow)
    .eq('meal', 'dinner')
    .maybeSingle();
  if (!meal || meal.diners === 'none') return null;
  if (meal.kind === 'cook') return meal.title || null;
  if (meal.kind !== 'recipe' || !meal.recipe_id) return null;
  const { data } = await db.from('dashi_recipes').select('title').eq('id', meal.recipe_id).maybeSingle();
  return data?.title || null;
}

export async function GET(req: NextRequest) {
  if (!(await allowed(req))) return reply({}, 401);
  try {
    const [menu, history, meal] = await Promise.all([
      readService(false, true),
      supabaseAdmin().from('daizu_tastings').select('*'),
      dinner().catch(() => null),
    ]);
    if (
      history.error ||
      !menu.ingredients.length ||
      !menu.catalog?.length ||
      !('needs_check' in menu.ingredients[0])
    )
      throw Error();
    const ingredients = menu.ingredients.map((i) =>
      i.name === 'Brandied cherries' && !i.bottle ? { ...i, bottle: 'Luxardo cherries' } : i,
    );
    return reply({
      menu: { catalog: menu.catalog, ingredients, milks: menu.milks },
      history: history.data,
      dinner: meal,
    });
  } catch {
    return reply({ error: 'Couldn’t load tonight’s cabinet.' }, 503);
  }
}
export async function POST(req: NextRequest) {
  if (!(await allowed(req))) return reply({}, 401);
  if (req.headers.get('sec-fetch-site') === 'cross-site') return reply({}, 403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply({}, 415);
  const body = await req.json().catch(() => null);
  if (
    !body ||
    !Number.isSafeInteger(body.drink_id) ||
    body.drink_id < 1 ||
    !['Nathan', 'Dez'].includes(body.person) ||
    !['made', 'favourite'].includes(body.action) ||
    !Number.isSafeInteger(body.made_count) ||
    body.made_count < 0 ||
    typeof body.favourite !== 'boolean'
  )
    return reply({}, 400);
  const { data, error } = await supabaseAdmin().rpc('daizu_record_tasting', {
    p_person: body.person,
    p_drink: body.drink_id,
    p_count: body.made_count,
    p_favourite: body.favourite,
    p_action: body.action,
  });
  if (error) return reply({}, error.code === 'P0001' ? 409 : 503);
  return reply(data);
}
