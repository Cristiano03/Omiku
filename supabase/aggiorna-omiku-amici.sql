-- Omiku · Friends (step 11a). Run it once in Supabase › SQL Editor. Safe to run again.
-- The existing tables stay "own rows only". Friends see each other's things only through the functions below,
-- which check the friendship and the privacy choices first.

-- 1. Friendships: one row per pair, "pending" until the other player accepts.
create table if not exists public.friendships (
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (requester, addressee),
  check (requester <> addressee)
);
create index if not exists friendships_addressee_idx on public.friendships (addressee);
create unique index if not exists friendships_pair_key on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.friendships enable row level security;
drop policy if exists mine_read on public.friendships;
create policy mine_read on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
-- Unfriend, decline or cancel a request: either side may delete the row.
drop policy if exists mine_delete on public.friendships;
create policy mine_delete on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));
-- No insert/update policies: requests and accepts go through friend_request / friend_respond.

-- 2. Helpers (schema app is not exposed by the API).
create or replace function app.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted' and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create or replace function app.friends_of(u uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select case when f.requester = u then f.addressee else f.requester end
  from public.friendships f where f.status = 'accepted' and u in (f.requester, f.addressee);
$$;

-- Can `viewer` see `owner`'s profile? Public: everyone. Friends: friends only. Only me: nobody else.
create or replace function app.can_see_profile(viewer uuid, owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select viewer = owner or exists (
    select 1 from public.profiles p where p.id = owner
      and (p.privacy = 'public' or (p.privacy = 'friends' and app.is_friend(viewer, owner)))
  );
$$;

-- "Only me" also closes the decks, whatever their own visibility says. Used by every function that shows someone else's deck.
create or replace function app.is_private(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = owner and p.privacy = 'only_me');
$$;

-- 3. Find players by username (3+ characters). Players with "Only me" privacy don't show up.
create or replace function public.search_players(p_q text)
returns table (id uuid, username text, display_name text, card_color text, relation text, mutual int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.card_color,
    case
      when app.is_friend(auth.uid(), p.id) then 'friend'
      when exists (select 1 from public.friendships f where f.requester = auth.uid() and f.addressee = p.id) then 'outgoing'
      when exists (select 1 from public.friendships f where f.requester = p.id and f.addressee = auth.uid()) then 'incoming'
      else 'none'
    end,
    (select count(*)::int from app.friends_of(auth.uid()) x where x in (select app.friends_of(p.id)))
  from public.profiles p
  where auth.uid() is not null and length(trim(p_q)) >= 3
    and left(p.username, length(trim(p_q))) = lower(trim(p_q)) and p.id <> auth.uid() and p.privacy <> 'only_me'
  order by p.username limit 20;
$$;

-- 4. Send a request (or accept theirs if they already asked). Respects "Friend requests" in Settings.
create or replace function public.friend_request(p_user uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); rule text;
begin
  if me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_user = me then raise exception 'that is you' using errcode = '22023'; end if;
  if app.is_friend(me, p_user) then return 'friend'; end if;
  if exists (select 1 from public.friendships where requester = p_user and addressee = me) then
    update public.friendships set status = 'accepted', accepted_at = now() where requester = p_user and addressee = me;
    return 'friend';
  end if;
  select friend_requests into rule from public.profiles where id = p_user and privacy <> 'only_me';
  if rule is null or rule = 'nobody'
     or (rule = 'friends_of_friends' and not exists (select 1 from app.friends_of(me) x where x in (select app.friends_of(p_user)))) then
    raise exception 'not accepting requests' using errcode = '42501';
  end if;
  insert into public.friendships (requester, addressee) values (me, p_user) on conflict do nothing;
  return 'outgoing';
end $$;

-- 5. Accept or decline a request you received.
create or replace function public.friend_respond(p_user uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_accept then
    update public.friendships set status = 'accepted', accepted_at = now()
      where requester = p_user and addressee = auth.uid() and status = 'pending';
  else
    delete from public.friendships where requester = p_user and addressee = auth.uid() and status = 'pending';
  end if;
end $$;

-- 6. Your friends and requests, with their public profile bits.
create or replace function public.friends_list()
returns table (id uuid, username text, display_name text, card_color text, relation text, since timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.id, p.username, coalesce(p.display_name, ''), p.card_color, o.relation, o.since
  from (
    select case when f.requester = auth.uid() then f.addressee else f.requester end as id,
      case when f.status = 'accepted' then 'friend' when f.requester = auth.uid() then 'outgoing' else 'incoming' end as relation,
      coalesce(f.accepted_at, f.created_at) as since
    from public.friendships f where auth.uid() in (f.requester, f.addressee)
  ) o left join public.profiles p on p.id = o.id
  order by o.relation, p.username;
$$;

-- 7. A player's profile, if you may see it, with their counts.
create or replace function public.player_profile(p_user uuid)
returns table (id uuid, username text, display_name text, bio text, color_identity text[], card_color text,
  pet_printing_id uuid, pet_note text, spotlight bigint[], is_friend boolean, decks int, cards int, friends int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.display_name, p.bio, p.color_identity, p.card_color, p.pet_printing_id, p.pet_note, p.spotlight,
    app.is_friend(auth.uid(), p.id),
    (select count(*)::int from public.decks d where d.user_id = p.id and not d.archived
       and (d.visibility = 'published' or (d.visibility = 'friends' and app.is_friend(auth.uid(), p.id)))),
    (select coalesce(sum(i.qty), 0)::int from public.collection_items i where i.user_id = p.id),
    (select count(*)::int from app.friends_of(p.id))
  from public.profiles p where p.id = p_user and app.can_see_profile(auth.uid(), p.id);
$$;

-- 8. The decks of a player you may see: published ones, plus "friends" ones for friends. Never hidden ones.
create or replace function public.player_decks(p_user uuid)
returns table (id bigint, name text, updated_at timestamptz, cards int, ci text[], commanders text, box_color text,
  bracket smallint, playstyle text, art_printing_id uuid, art text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.name, d.updated_at,
    (select coalesce(sum(qty), 0)::int from public.deck_cards where deck_id = d.id),
    coalesce((select array_agg(distinct x order by x) from public.deck_cards dc join public.cards c on c.oracle_id = dc.oracle_id,
      unnest(c.color_identity) x where dc.deck_id = d.id and dc.is_commander), '{}'),
    coalesce((select string_agg(c.name, ' + ' order by c.name) from public.deck_cards dc join public.cards c on c.oracle_id = dc.oracle_id
      where dc.deck_id = d.id and dc.is_commander), ''),
    d.box_color, d.bracket, d.playstyle, pr.id, pr.image_small
  from public.decks d
  left join lateral (
    select p.id, p.image_small from public.deck_cards dc join public.printings p on p.oracle_id = dc.oracle_id
    where dc.deck_id = d.id and dc.is_commander order by (p.id = dc.printing_id) desc nulls last limit 1
  ) pr on true
  where d.user_id = p_user and not d.archived
    and (d.user_id = auth.uid() or (not app.is_private(d.user_id)
      and (d.visibility = 'published' or (d.visibility = 'friends' and app.is_friend(auth.uid(), d.user_id)))))
  order by d.updated_at desc;
$$;

-- 9. One deck of another player (same visibility rules), with how many copies of each card *you* own (Clone deck).
create or replace function public.player_deck(p_id bigint) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'deck', json_build_object('id', d.id, 'user_id', d.user_id, 'name', d.name, 'description', d.description, 'box_color', d.box_color,
      'bracket', d.bracket, 'playstyle', d.playstyle, 'game_plan', d.game_plan, 'updated_at', d.updated_at,
      'owner', (select json_build_object('username', p.username, 'display_name', p.display_name) from public.profiles p where p.id = d.user_id)),
    'rows', coalesce((select json_agg(r order by r.is_commander desc, r.name) from (
      select c.oracle_id, c.name, c.color_identity, c.cmc::float as cmc, c.mana_cost, c.type_line, c.oracle_text,
        pr.id as printing_id, pr.image_small as image, pr.set_code, pr.collector_number, pr.price_eur, pr.price_eur_foil,
        dc.is_commander, dc.qty::int as need,
        coalesce((select sum(i.qty) from public.collection_items i join public.printings p2 on p2.id = i.printing_id
          where i.user_id = auth.uid() and p2.oracle_id = c.oracle_id), 0)::int as mine
      from public.deck_cards dc join public.cards c on c.oracle_id = dc.oracle_id
      left join lateral (select p.* from public.printings p where p.oracle_id = dc.oracle_id
        order by (p.id = dc.printing_id) desc nulls last, p.set_code limit 1) pr on true
      where dc.deck_id = d.id) r), '[]'::json))
  from public.decks d
  where d.id = p_id and not d.archived
    and (d.user_id = auth.uid() or (not app.is_private(d.user_id)
      and (d.visibility = 'published' or (d.visibility = 'friends' and app.is_friend(auth.uid(), d.user_id)))));
$$;

-- 10. A friend's collection (friends only, not with "Only me"), with the copies free from their decks.
create or replace function public.friend_collection(p_user uuid)
returns table (printing_id uuid, oracle_id uuid, name text, set_code text, collector_number text, image text,
  type_line text, color_identity text[], qty int, free int, price numeric)
language sql stable security definer set search_path = '' as $$
  select i.printing_id, p.oracle_id, c.name, p.set_code, p.collector_number, p.image_small, c.type_line, c.color_identity,
    sum(i.qty)::int, sum(i.qty - coalesce((select sum(a.qty) from public.deck_assignments a where a.item_id = i.id), 0))::int,
    max(coalesce(p.price_eur, p.price_eur_foil))
  from public.collection_items i join public.printings p on p.id = i.printing_id join public.cards c on c.oracle_id = p.oracle_id
  where i.user_id = p_user and app.is_friend(auth.uid(), p_user)
    and exists (select 1 from public.profiles pf where pf.id = p_user and pf.privacy <> 'only_me')
  group by i.printing_id, p.oracle_id, c.name, p.set_code, p.collector_number, p.image_small, c.type_line, c.color_identity
  order by c.name;
$$;

-- 11. Cards for your decks: a friend's free copies of cards missing from your decks or on your wishlist.
create or replace function public.cards_for_my_decks(p_user uuid)
returns table (printing_id uuid, oracle_id uuid, name text, image text, free int, price numeric, deck_id bigint, deck_name text, wished boolean)
language sql stable security definer set search_path = '' as $$
  with theirs as (
    select p.id as printing_id, p.oracle_id, c.name, p.image_small, coalesce(p.price_eur, p.price_eur_foil) as price,
      (i.qty - coalesce((select sum(a.qty) from public.deck_assignments a where a.item_id = i.id), 0)) as free
    from public.collection_items i join public.printings p on p.id = i.printing_id join public.cards c on c.oracle_id = p.oracle_id
    where i.user_id = p_user and app.is_friend(auth.uid(), p_user)
      and exists (select 1 from public.profiles pf where pf.id = p_user and pf.privacy <> 'only_me')
  ), needed as (
    select dc.oracle_id, min(d.id) as deck_id
    from public.deck_cards dc join public.decks d on d.id = dc.deck_id
    where d.user_id = auth.uid() and not d.archived and d.mode = 'physical'
      and dc.qty > coalesce((select sum(a.qty) from public.deck_assignments a join public.collection_items i on i.id = a.item_id
        join public.printings p on p.id = i.printing_id where a.deck_id = d.id and p.oracle_id = dc.oracle_id), 0)
    group by dc.oracle_id
  )
  select distinct on (t.oracle_id) t.printing_id, t.oracle_id, t.name, t.image_small, t.free::int, t.price, n.deck_id,
    (select name from public.decks where id = n.deck_id),
    exists (select 1 from public.wishlist w where w.user_id = auth.uid() and w.oracle_id = t.oracle_id)
  from theirs t left join needed n on n.oracle_id = t.oracle_id
  where t.free > 0 and (n.oracle_id is not null or exists (select 1 from public.wishlist w where w.user_id = auth.uid() and w.oracle_id = t.oracle_id))
  order by t.oracle_id, t.price desc nulls last;
$$;

-- Only signed-in players may call them.
revoke execute on function public.search_players(text), public.friend_request(uuid), public.friend_respond(uuid, boolean),
  public.friends_list(), public.player_profile(uuid), public.player_decks(uuid), public.player_deck(bigint),
  public.friend_collection(uuid), public.cards_for_my_decks(uuid) from public, anon;
grant execute on function public.search_players(text), public.friend_request(uuid), public.friend_respond(uuid, boolean),
  public.friends_list(), public.player_profile(uuid), public.player_decks(uuid), public.player_deck(bigint),
  public.friend_collection(uuid), public.cards_for_my_decks(uuid) to authenticated;
revoke execute on function app.is_friend(uuid, uuid), app.friends_of(uuid), app.can_see_profile(uuid, uuid), app.is_private(uuid) from public, anon;
