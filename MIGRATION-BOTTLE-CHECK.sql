-- Apply after the private library in SCHEMA-SYNC.sql. No backfill means an
-- existing stock switch is neither a check nor evidence of when a bottle opened.
begin;
alter table public.daizu_ingredients
  add column if not exists checked_at timestamptz,
  add column if not exists opened_on date,
  add column if not exists level text check (level in ('full','half','low','empty'));

-- A stock toggle from the existing cabinet, library or ticket screen can end
-- a bottle too. Never carry a previous bottle's age or level onto its refill.
create or replace function public.daizu_reset_bottle() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.opened_on := null;
  new.level := case when new.on_hand then null else 'empty' end;
  return new;
end $$;
revoke all on function public.daizu_reset_bottle() from public, anon, authenticated;
drop trigger if exists daizu_reset_bottle on public.daizu_ingredients;
create trigger daizu_reset_bottle before update of on_hand on public.daizu_ingredients
  for each row when (old.on_hand is distinct from new.on_hand and
    old.checked_at is not null and new.checked_at is not distinct from old.checked_at)
  execute function public.daizu_reset_bottle();

-- Service role has only SELECT on the library. Keep this narrow privilege
-- boundary and acquire locks in the same order as daizu_save_library.
create or replace function public.daizu_check_bottle(
  p_id bigint, p_previous jsonb, p_level text, p_opened_on date
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  latest integer;
  item public.daizu_ingredients%rowtype;
  prior_time timestamptz := (p_previous->>'checked_at')::timestamptz;
  stocked boolean := p_level <> 'empty';
begin
  if p_id is null or p_id < 1 or p_level is null or p_level not in ('full','half','low','empty')
      or (not stocked and p_opened_on is not null)
      or p_opened_on > (clock_timestamp() at time zone 'America/Los_Angeles')::date
      or jsonb_typeof(p_previous) is distinct from 'object'
      or not (p_previous ?& array['name','group_name','on_hand','checked_at','opened_on','level']) then
    raise exception 'Invalid check' using errcode = '22023';
  end if;
  select revision into strict latest from public.daizu_library where id for update;
  select * into item from public.daizu_ingredients where id = p_id for update;
  if not found then raise exception 'Missing ingredient'; end if;

  if (item.name, item.group_name) is distinct from
      (p_previous->>'name', p_previous->>'group_name') then
    raise exception 'Ingredient changed';
  end if;
  if (item.on_hand, item.checked_at, item.opened_on, item.level) is distinct from
      ((p_previous->>'on_hand')::boolean, prior_time, (p_previous->>'opened_on')::date, p_previous->>'level') then
    -- A response may have been lost after commit. Only acknowledge an already
    -- checked, identical result. Never retimestamp it or increment twice.
    if item.checked_at is not null and item.checked_at is distinct from prior_time
        and (item.on_hand, item.level, item.opened_on) is not distinct from
            (stocked, p_level, p_opened_on) then
      return jsonb_build_object('ingredient', item, 'revision', latest);
    end if;
    return jsonb_build_object('conflict', true, 'ingredient', item, 'revision', latest);
  end if;

  update public.daizu_ingredients set on_hand = stocked, level = p_level,
    opened_on = p_opened_on,
    checked_at = greatest(clock_timestamp(), item.checked_at + interval '1 microsecond')
    where id = p_id returning * into item;
  update public.daizu_library set revision = revision + 1 where id returning revision into strict latest;
  return jsonb_build_object('ingredient', item, 'revision', latest);
end $$;
revoke all on function public.daizu_check_bottle(bigint,jsonb,text,date) from public, anon, authenticated;
grant execute on function public.daizu_check_bottle(bigint,jsonb,text,date) to service_role;
commit;
