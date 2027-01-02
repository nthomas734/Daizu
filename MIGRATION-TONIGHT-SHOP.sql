-- Standalone after MIGRATION-TONIGHT. The household route computes
-- amounts from this snapshot. Only its explicit send passes an expected state.
begin;
create or replace function public.daizu_tonight_shop(
  stock_ids bigint[], expected jsonb default null, additions jsonb default null
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  snapshot jsonb;
  item record;
  grocery text[];
  added integer := 0;
  seen text[] := '{}';
begin
  if stock_ids is null or cardinality(stock_ids) not between 1 and 512
     or array_ndims(stock_ids) <> 1
     or (select count(distinct n) from unnest(stock_ids) n where n > 0) <> cardinality(stock_ids)
     or (expected is null) <> (additions is null) then
    raise exception 'Invalid shop' using errcode = '22023';
  end if;

  if expected is not null then
    if jsonb_typeof(additions) <> 'array' or jsonb_array_length(additions) not between 1 and cardinality(stock_ids) then
      raise exception 'Invalid additions' using errcode = '22023';
    end if;
    -- Follow cabinet/receive lock order. Cover on-hand inputs too. The list
    -- lock prevents phantom inserts even from writers outside Daizu.
    perform 1 from public.daizu_ingredients where id = any(stock_ids) order by id for share;
    lock table public.dashi_list_items in share row exclusive mode;
  end if;

  select jsonb_build_object(
    'revision', (select revision from public.daizu_library where id),
    'stock', (select jsonb_agg(jsonb_build_object('id',id,'name',name,'group_name',group_name,
                'have',on_hand and not needs_check) order by id) from public.daizu_ingredients where id = any(stock_ids)),
    'pending', coalesce((
      select jsonb_agg(jsonb_build_object('id',d.id, 'name',d.name, 'qty_display',d.qty_display,
                 'qty_note',d.qty_note,'meal',source.meal) order by d.id)
      from public.dashi_list_items d
      left join lateral (
        -- Attribute only an unambiguous scheduled meal in the current week.
        select case when count(*) = 1 then min(to_char(w.week_start + m.day_of_week, 'FMDay')
                    || '''s ' || m.meal) end as meal
        from public.dashi_menu_weeks w join public.dashi_menu_days m on m.week_id = w.id
        where w.id = d.week_id and (now() at time zone 'America/Los_Angeles')::date
              between w.week_start and w.week_start + 6
          and coalesce(cardinality(d.source_recipes),0) <= 1
          and m.recipe_id = coalesce(d.source_recipes[1],d.recipe_id)
      ) source on true
      where not d.checked
    ),'[]'::jsonb)
  ) into snapshot;
  if coalesce(jsonb_array_length(snapshot->'stock'),0) <> cardinality(stock_ids) then
    raise exception 'Stock changed';
  end if;
  if expected is null then return snapshot; end if;
  if snapshot is distinct from expected then raise exception 'List changed'; end if;

  for item in
    select i.id, btrim(i.name) as name, i.group_name, a.qty
    from jsonb_to_recordset(additions) as a(id bigint,qty text)
    join public.daizu_ingredients i on i.id = a.id
    where i.id = any(stock_ids) and not (i.on_hand and not i.needs_check) and i.group_name not in ('Essentials','Prep')
  loop
    if item.qty is null or length(item.qty) not between 1 and 48
       or item.qty !~ '^(Check amount|[0-9]+([.][0-9]+)?( [a-z]+)?)$'
       or length(item.name) not between 1 and 120 or item.name ~ '[[:cntrl:]]'
       or public.daizu_grocery_key(item.name) = any(seen) then
      raise exception 'Invalid shop item' using errcode = '22023';
    end if;
    seen := array_append(seen,public.daizu_grocery_key(item.name));
    grocery := case
      when item.group_name in ('Spirits','Liqueurs & bitters','Wine & beer') then array['bottle','other']
      when item.name ~* '(syrup|agave|honey)' then array['honey','pantry']
      when item.group_name = 'Mixers' then array['bottle','pantry']
      when item.name ~* '(ice cream|sorbet|ice cubes|pebble ice)' then array['basket','frozen']
      when item.name ~* '(lemon|lime|grapefruit|orange)' and item.group_name = 'Fresh' then array['lemon','produce']
      when item.name ~* '(mint|sage|rosemary|dill|basil)' then array['herbs','produce']
      when item.name ~* 'cucumber' then array['greens','produce']
      when item.name ~* 'egg' then array['egg','dairy']
      when item.name ~* '(milk|cream|yogurt|butter)' then array['cream','dairy']
      when item.group_name = 'Fresh' then array['fruit','produce']
      when item.name ~* '(salt|pepper|spice|cinnamon|nutmeg)' then array['shaker','spices']
      when item.group_name = 'Pantry' then array['bag','pantry']
      else array['bag','other'] end;
    -- Keep the original stock label and receipt marker for cabinet/undo.
    -- Manual deltas survive meal list rebuilds. Never edit a Dashi-owned row.
    insert into public.dashi_list_items(name,icon,aisle,qty_display,qty_note,checked)
    values(item.name,grocery[1],grocery[2],item.qty,'Daizu · ' || item.qty,false);
    added := added + 1;
  end loop;
  if added <> jsonb_array_length(additions) then raise exception 'Stock changed'; end if;
  return jsonb_build_object('added',added);
end $$;
revoke execute on function public.daizu_tonight_shop(bigint[],jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.daizu_tonight_shop(bigint[],jsonb,jsonb) to service_role;
commit;
