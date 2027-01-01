-- Omiku · Exchanges between friends: trades, gifts, loans (step 11c).
-- Run it once in Supabase › SQL Editor, after aggiorna-omiku-amici.sql. Safe to run again.
-- Players read their own exchanges; every change goes through the functions below, which check friendship,
-- turns and that the cards are still there. Cards change hands only when both sides agree:
--   trade: one proposes → the other accepts, declines or changes it (then it's the first one's turn) → both tap "We swapped" → cards move.
--   gift:  the giver sends → the receiver accepts → the card moves.
--   loan:  the lender sends → the borrower accepts (nothing moves) → either marks it given back.

create table if not exists public.exchanges (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('trade', 'gift', 'loan')),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'agreed', 'done', 'declined', 'canceled', 'returned')),
  turn uuid,                                   -- trade: who has to answer now
  from_swapped boolean not null default false, -- trade: "We swapped" tapped by each side
  to_swapped boolean not null default false,
  due_date date,                               -- loan: give it back by
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_user <> to_user)
);
create index if not exists exchanges_from_idx on public.exchanges (from_user, updated_at desc);
create index if not exists exchanges_to_idx on public.exchanges (to_user, updated_at desc);

create table if not exists public.exchange_items (
  exchange_id bigint not null references public.exchanges(id) on delete cascade,
  item_id bigint not null,                     -- the giver's collection row (no FK: the row may change later)
  giver uuid not null references auth.users(id) on delete cascade,
  printing_id uuid not null references public.printings(id),
  qty int not null check (qty between 1 and 100),
  added_by uuid not null,                      -- who put it in ("New" after a change)
  primary key (exchange_id, item_id)
);
-- What was promised, as it was when it was picked (null in exchanges made before these columns existed).
alter table public.exchange_items add column if not exists lang text, add column if not exists finish text, add column if not exists condition text;
create index if not exists exchange_items_printing_idx on public.exchange_items (printing_id);
create index if not exists exchange_items_giver_idx on public.exchange_items (giver);

alter table public.exchanges enable row level security;
alter table public.exchange_items enable row level security;
drop policy if exists mine_read on public.exchanges;
create policy mine_read on public.exchanges for select to authenticated using ((select auth.uid()) in (from_user, to_user));
drop policy if exists mine_read on public.exchange_items;
create policy mine_read on public.exchange_items for select to authenticated
  using (exists (select 1 from public.exchanges e where e.id = exchange_id and (select auth.uid()) in (e.from_user, e.to_user)));
-- No insert/update/delete policies: only the functions below change exchanges.

-- Moves copies of one collection row from a player to another. Reserved copies leave their decks (the deck shows them
-- missing); both players' decks for that card are re-synced; the receiver's wishlist drops what they got.
-- Refused if the row is gone or is no longer the copy that was promised (its owner can edit it after agreeing).
drop function if exists app.move_copies(bigint, int, uuid, uuid);
create or replace function app.move_copies(p public.exchange_items, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p_item bigint := p.item_id; p_qty int := p.qty; p_from uuid := p.giver; it public.collection_items; oracle uuid; assigned int; over int; r record; t int;
begin
  select * into it from public.collection_items where id = p_item and user_id = p_from for update;
  if not found or it.qty < p_qty or it.printing_id <> p.printing_id
    or it.lang <> coalesce(p.lang, it.lang) or it.finish <> coalesce(p.finish, it.finish) or it.condition <> coalesce(p.condition, it.condition) then raise exception 'Some cards are no longer in the collection' using errcode = 'P0002'; end if;
  select oracle_id into oracle from public.printings where id = it.printing_id;
  select coalesce(sum(qty), 0) into assigned from public.deck_assignments where item_id = p_item;
  over := assigned - (it.qty - p_qty);
  for r in select deck_id, qty from public.deck_assignments where item_id = p_item order by deck_id loop
    exit when over <= 0;
    t := least(over, r.qty);
    if t = r.qty then delete from public.deck_assignments where deck_id = r.deck_id and item_id = p_item;
    else update public.deck_assignments set qty = qty - t where deck_id = r.deck_id and item_id = p_item; end if;
    over := over - t;
  end loop;
  if it.qty = p_qty then delete from public.collection_items where id = p_item;
  else update public.collection_items set qty = qty - p_qty where id = p_item; end if;
  insert into public.collection_items (user_id, printing_id, qty, lang, finish, condition)
    values (p_to, it.printing_id, p_qty, it.lang, it.finish, it.condition)
    on conflict (user_id, printing_id, lang, finish, condition) do update set qty = public.collection_items.qty + excluded.qty;
  for r in select distinct dc.deck_id from public.deck_cards dc join public.decks d on d.id = dc.deck_id
    where dc.oracle_id = oracle and d.user_id in (p_from, p_to) and d.mode = 'physical' and not d.archived loop
    perform app.sync_deck(r.deck_id);
  end loop;
  delete from public.wishlist where user_id = p_to and oracle_id = oracle and qty_wanted <= p_qty;
  update public.wishlist set qty_wanted = qty_wanted - p_qty where user_id = p_to and oracle_id = oracle and qty_wanted > p_qty;
end $$;
revoke execute on function app.move_copies(public.exchange_items, uuid) from public, anon, authenticated;

-- Checks the cards of an exchange and stores them. p_items = [{"item_id": 12, "qty": 1}, …]
-- Gifts and loans: only your own cards. Trades: yours and the friend's.
create or replace function app.put_items(p_ex public.exchanges, p_items jsonb, p_by uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare x jsonb; it public.collection_items; n int;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Pick at least one card' using errcode = '22023'; end if;
  if jsonb_array_length(p_items) > 100 then raise exception 'At most 100 cards' using errcode = '22023'; end if;
  delete from public.exchange_items where exchange_id = p_ex.id;
  for x in select * from jsonb_array_elements(p_items) loop
    n := (x->>'qty')::int;
    select * into it from public.collection_items where id = (x->>'item_id')::bigint;
    if not found or n is null or n < 1 or n > it.qty then raise exception 'Some cards are no longer in the collection' using errcode = 'P0002'; end if;
    if it.user_id not in (p_ex.from_user, p_ex.to_user) or (p_ex.kind <> 'trade' and it.user_id <> p_ex.from_user) then
      raise exception 'These cards are not part of this exchange' using errcode = '42501';
    end if;
    insert into public.exchange_items (exchange_id, item_id, giver, printing_id, lang, finish, condition, qty, added_by)
      values (p_ex.id, it.id, it.user_id, it.printing_id, it.lang, it.finish, it.condition, n, p_by);
  end loop;
end $$;
revoke execute on function app.put_items(public.exchanges, jsonb, uuid) from public, anon, authenticated;

-- New trade, gift or loan with a friend. Returns its id.
create or replace function public.exchange_create(p_kind text, p_to uuid, p_items jsonb, p_due date default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ex public.exchanges;
begin
  if me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not app.is_friend(me, p_to) then raise exception 'Exchanges are between friends' using errcode = '42501'; end if;
  insert into public.exchanges (kind, from_user, to_user, turn, due_date)
    values (p_kind, me, p_to, p_to, case when p_kind = 'loan' then p_due end) returning * into ex;
  perform app.put_items(ex, p_items, me);
  return ex.id;
end $$;

-- Trade: change the cards when it's your turn. Then it's the other player's turn.
create or replace function public.exchange_change(p_id bigint, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ex public.exchanges; old jsonb;
begin
  select * into ex from public.exchanges where id = p_id for update;
  if not found or ex.kind <> 'trade' or ex.status <> 'open' or ex.turn is distinct from me then
    raise exception 'You can''t change this trade now' using errcode = '42501';
  end if;
  select coalesce(jsonb_object_agg(item_id::text, added_by), '{}') into old from public.exchange_items where exchange_id = p_id;
  perform app.put_items(ex, p_items, me);
  -- Cards that were already there keep their author, so only real changes show as "New".
  update public.exchange_items set added_by = (old->>(item_id::text))::uuid
    where exchange_id = p_id and old ? (item_id::text);
  update public.exchanges set turn = case when from_user = me then to_user else from_user end, updated_at = now() where id = p_id;
end $$;

-- accept · decline · cancel · swapped · returned (who may do what is checked here).
create or replace function public.exchange_act(p_id bigint, p_action text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ex public.exchanges; r public.exchange_items;
begin
  select * into ex from public.exchanges where id = p_id for update;
  if not found or me not in (ex.from_user, ex.to_user) then raise exception 'Exchange not found' using errcode = 'P0002'; end if;

  -- Whoever started it may cancel while it's open. An agreed trade can be canceled by both (before the swap). A lent card comes back with "returned".
  if p_action = 'cancel' and ((ex.status = 'open' and ex.from_user = me) or (ex.status = 'agreed' and ex.kind = 'trade')) then
    update public.exchanges set status = 'canceled', updated_at = now() where id = p_id;
  elsif p_action = 'decline' and ex.status = 'open' and ((ex.kind = 'trade' and ex.turn = me) or (ex.kind <> 'trade' and ex.to_user = me)) then
    update public.exchanges set status = 'declined', updated_at = now() where id = p_id;
  elsif p_action = 'accept' and ex.status = 'open' and ex.kind = 'trade' and ex.turn = me then
    update public.exchanges set status = 'agreed', turn = null, updated_at = now() where id = p_id;
  elsif p_action = 'accept' and ex.status = 'open' and ex.kind = 'gift' and ex.to_user = me then
    for r in select * from public.exchange_items where exchange_id = p_id loop
      perform app.move_copies(r, me);
    end loop;
    update public.exchanges set status = 'done', updated_at = now() where id = p_id;
  elsif p_action = 'accept' and ex.status = 'open' and ex.kind = 'loan' and ex.to_user = me then
    update public.exchanges set status = 'agreed', updated_at = now() where id = p_id;
  elsif p_action = 'swapped' and ex.status = 'agreed' and ex.kind = 'trade' then
    if ex.from_user = me then update public.exchanges set from_swapped = true, updated_at = now() where id = p_id;
    else update public.exchanges set to_swapped = true, updated_at = now() where id = p_id; end if;
    select * into ex from public.exchanges where id = p_id;
    if ex.from_swapped and ex.to_swapped then
      for r in select * from public.exchange_items where exchange_id = p_id loop
        perform app.move_copies(r, case when r.giver = ex.from_user then ex.to_user else ex.from_user end);
      end loop;
      update public.exchanges set status = 'done', updated_at = now() where id = p_id;
    end if;
  elsif p_action = 'returned' and ex.status = 'agreed' and ex.kind = 'loan' then
    update public.exchanges set status = 'returned', updated_at = now() where id = p_id;
  else
    raise exception 'You can''t do that now' using errcode = '42501';
  end if;
  return (select status from public.exchanges where id = p_id);
end $$;

-- Your exchanges, newest first, with the other player and every card (name, image, price, the decks it is in now).
create or replace function public.exchanges_list() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.updated_at desc), '[]'::json) from (
    select e.id, e.kind, e.status, e.turn, e.from_user, e.to_user, e.from_swapped, e.to_swapped, e.due_date, e.created_at, e.updated_at,
      (select json_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'card_color', p.card_color)
        from public.profiles p where p.id = case when e.from_user = auth.uid() then e.to_user else e.from_user end) as other,
      (select coalesce(json_agg(json_build_object(
          'item_id', i.item_id, 'giver', i.giver, 'printing_id', i.printing_id, 'qty', i.qty, 'added_by', i.added_by,
          'name', c.name, 'image', pr.image_small, 'set_code', pr.set_code, 'price', coalesce(pr.price_eur, pr.price_eur_foil),
          'decks', (select coalesce(json_agg(d.name), '[]'::json) from public.deck_assignments a join public.decks d on d.id = a.deck_id
                    where a.item_id = i.item_id and d.user_id = auth.uid())
        ) order by c.name), '[]'::json)
        from public.exchange_items i join public.printings pr on pr.id = i.printing_id join public.cards c on c.oracle_id = pr.oracle_id
        where i.exchange_id = e.id) as items
    from public.exchanges e where auth.uid() in (e.from_user, e.to_user)
  ) x;
$$;

-- A friend's copies you can ask for in a trade: their free copies, marked when they fit your decks or wishlist.
create or replace function public.friend_items(p_user uuid)
returns table (item_id bigint, printing_id uuid, name text, set_code text, image text, finish text, condition text,
  free int, price numeric, deck_name text, wished boolean, in_trade boolean)
language sql stable security definer set search_path = '' as $$
  select i.id, i.printing_id, c.name, p.set_code, p.image_small, i.finish, i.condition,
    (i.qty - coalesce((select sum(a.qty) from public.deck_assignments a where a.item_id = i.id), 0))::int,
    coalesce(p.price_eur, p.price_eur_foil),
    (select d.name from public.deck_cards dc join public.decks d on d.id = dc.deck_id
      where d.user_id = auth.uid() and not d.archived and dc.oracle_id = p.oracle_id limit 1),
    exists (select 1 from public.wishlist w where w.user_id = auth.uid() and w.oracle_id = p.oracle_id),
    exists (select 1 from public.exchange_items xi join public.exchanges e on e.id = xi.exchange_id
      where xi.item_id = i.id and e.status in ('open', 'agreed'))
  from public.collection_items i join public.printings p on p.id = i.printing_id join public.cards c on c.oracle_id = p.oracle_id
  where i.user_id = p_user and app.is_friend(auth.uid(), p_user)
    and exists (select 1 from public.profiles pf where pf.id = p_user and pf.privacy <> 'only_me')
    and i.qty - coalesce((select sum(a.qty) from public.deck_assignments a where a.item_id = i.id), 0) > 0
  order by c.name;
$$;

revoke execute on function public.exchange_create(text, uuid, jsonb, date), public.exchange_change(bigint, jsonb),
  public.exchange_act(bigint, text), public.exchanges_list(), public.friend_items(uuid) from public, anon;
grant execute on function public.exchange_create(text, uuid, jsonb, date), public.exchange_change(bigint, jsonb),
  public.exchange_act(bigint, text), public.exchanges_list(), public.friend_items(uuid) to authenticated;
