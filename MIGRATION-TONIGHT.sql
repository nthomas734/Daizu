-- Apply after MIGRATION-BOTTLE-CHECK.sql. Only the private planner consults
-- needs_check. Existing service, tickets and the household's flags are intact.
begin;
do $$
begin
 if not exists (select from information_schema.columns where table_schema='public'
   and table_name='daizu_ingredients' and column_name='needs_check') then
  alter table public.daizu_ingredients add column needs_check boolean not null default false;
  -- A private rollout can supply a JSON array of stock labels in the
  -- daizu.check_first session setting. With no verified baseline, ask about
  -- all pre-existing stock rather than trusting old demo flags.
  update public.daizu_ingredients set needs_check=true
   where on_hand and checked_at is null and (
    nullif(current_setting('daizu.check_first', true),'') is null or
    nullif(current_setting('daizu.check_first', true),'')::jsonb ? name);
 end if;
end $$;

create or replace function public.daizu_confirm_stock() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
 new.needs_check := false;
 return new;
end $$;
revoke all on function public.daizu_confirm_stock() from public, anon, authenticated;
drop trigger if exists daizu_confirm_stock on public.daizu_ingredients;
create trigger daizu_confirm_stock before update of on_hand,checked_at on public.daizu_ingredients
 for each row when (old.on_hand is distinct from new.on_hand or old.checked_at is distinct from new.checked_at)
 execute function public.daizu_confirm_stock();

create table if not exists public.daizu_tastings (
 drink_id bigint references public.daizu_drinks(id) on delete cascade,
 person text check (person in ('Nathan','Dez')),
 made_count integer not null default 0 check (made_count>=0),
 favourite boolean not null default false,
 primary key (drink_id,person)
);
alter table public.daizu_tastings enable row level security;
revoke all on public.daizu_tastings from public, anon, authenticated;
grant select on public.daizu_tastings to service_role;

-- Compare and set on both counters. Retrying a lost response cannot add a
-- second drink or undo another device's preference.
create or replace function public.daizu_record_tasting(
 p_drink bigint,p_person text,p_count integer,p_favourite boolean,p_action text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 v public.daizu_tastings%rowtype;
begin
 if p_action is null or p_action not in ('made','favourite') or not exists
  (select 1 from public.daizu_drinks where id=p_drink and side='bar')
 then raise exception 'Invalid tasting'; end if;
 insert into public.daizu_tastings(drink_id,person) values(p_drink,p_person) on conflict do nothing;
 update public.daizu_tastings set
  made_count=made_count+(p_action='made')::integer,
  favourite=case when p_action='favourite' then not favourite else favourite end
 where drink_id=p_drink and person=p_person and made_count=p_count and favourite=p_favourite
 returning * into v;
 if not found then raise exception 'Refresh tasting'; end if;
 return to_jsonb(v);
end $$;
revoke all on function public.daizu_record_tasting(bigint,text,integer,boolean,text) from public,anon,authenticated;
grant execute on function public.daizu_record_tasting(bigint,text,integer,boolean,text) to service_role;
-- Generic labels start unstocked. Don't change an existing bottle or link.

insert into public.daizu_ingredients(name,group_name,on_hand) values
 ('Absinthe','Spirits',false),
 ('Aged rhum agricole','Spirits',false),
 ('Apple brandy','Spirits',false),
 ('Barrel-aged gin','Spirits',false),
 ('Bison grass vodka','Spirits',false),
 ('Bonded bourbon','Spirits',false),
 ('Buddha’s Hand vodka','Spirits',false),
 ('Cachaça','Spirits',false),
 ('Canadian rye','Spirits',false),
 ('Cherry eau de vie','Spirits',false),
 ('Citron vodka','Spirits',false),
 ('Irish whiskey','Spirits',false),
 ('Navy-strength gin','Spirits',false),
 ('Old Tom gin','Spirits',false),
 ('Peach brandy','Spirits',false),
 ('Pisco','Spirits',false),
 ('Tennessee whiskey','Spirits',false),
 ('Génépy','Liqueurs & bitters',false),
 ('Herbsaint','Liqueurs & bitters',false),
 ('Abbott’s bitters','Liqueurs & bitters',false),
 ('Allspice liqueur','Liqueurs & bitters',false),
 ('Banane du Brésil','Liqueurs & bitters',false),
 ('Becherovka','Liqueurs & bitters',false),
 ('Celery bitters','Liqueurs & bitters',false),
 ('China-China Amer','Liqueurs & bitters',false),
 ('Crème de violette','Liqueurs & bitters',false),
 ('Damson gin liqueur','Liqueurs & bitters',false),
 ('Dark crème de cacao','Liqueurs & bitters',false),
 ('Dry curaçao','Liqueurs & bitters',false),
 ('Pernod pastis','Liqueurs & bitters',false),
 ('Pimm’s No. 1','Liqueurs & bitters',false),
 ('Sloe gin','Liqueurs & bitters',false),
 ('Suze','Liqueurs & bitters',false),
 ('Swedish punsch','Liqueurs & bitters',false),
 ('Velvet Falernum','Liqueurs & bitters',false),
 ('White crème de cacao','Liqueurs & bitters',false),
 ('White crème de menthe','Liqueurs & bitters',false),
 ('Wild sour cherry liqueur','Liqueurs & bitters',false),
 ('Xocolatl mole bitters','Liqueurs & bitters',false),
 ('Chardonnay','Wine & beer',false),
 ('Cream sherry','Wine & beer',false),
 ('Czech pilsner','Wine & beer',false),
 ('East India Solera sherry','Wine & beer',false),
 ('Hard apple cider','Wine & beer',false),
 ('Kina L’Aéro d’Or','Wine & beer',false),
 ('Palo cortado sherry','Wine & beer',false),
 ('Port','Wine & beer',false),
 ('Rainwater madeira','Wine & beer',false),
 ('Sercial madeira','Wine & beer',false),
 ('Sparkling apple cider','Wine & beer',false),
 ('Ginger ale','Mixers',false),
 ('Ginger beer','Mixers',false),
 ('Sugarcane syrup','Mixers',false),
 ('Unsweetened cranberry juice','Mixers',false),
 ('Apple','Fresh',false),
 ('Celery','Fresh',false),
 ('Dill','Fresh',false),
 ('Honey yogurt','Fresh',false),
 ('Vanilla ice cream','Fresh',false),
 ('Whole eggs','Fresh',false),
 ('Apple butter','Pantry',false),
 ('Bloody Mary spice mix','Pantry',false),
 ('Cholula','Pantry',false),
 ('Horseradish','Pantry',false),
 ('Maggi seasoning','Pantry',false),
 ('Maple syrup','Pantry',false),
 ('Matcha','Pantry',false),
 ('Olives','Pantry',false),
 ('Pickled baby peaches','Pantry',false),
 ('Raspberry gum syrup','Pantry',false),
 ('Shortbread cookies','Pantry',false),
 ('Valentina','Pantry',false),
 ('Worcestershire sauce','Pantry',false)
on conflict (name) do nothing;
commit;
