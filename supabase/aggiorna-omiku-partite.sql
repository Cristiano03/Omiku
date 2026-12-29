-- Omiku · Saved games and Join (step 11d). Run it once in Supabase › SQL Editor, after aggiorna-omiku-amici.sql. Safe to run again.
-- At the end of a game the host saves it; the recap shows a QR. Whoever scans it opens /join/<id>, even without the app,
-- picks their seat and keeps the game and their commander. A seat belongs to one account at most.

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  host uuid not null default auth.uid() references auth.users(id) on delete cascade,
  played_at timestamptz not null default now(),
  minutes int check (minutes between 0 and 1440),
  players int not null check (players between 2 and 6),
  winner_seat int check (winner_seat between 0 and 5),
  created_at timestamptz not null default now()
);
create index if not exists games_host_idx on public.games (host, played_at desc);

create table if not exists public.game_seats (
  game_id uuid not null references public.games(id) on delete cascade,
  seat int not null check (seat between 0 and 5),
  name text not null check (length(trim(name)) between 1 and 24),
  user_id uuid references auth.users(id) on delete set null,
  commander_name text check (length(commander_name) <= 200),
  commander_printing uuid references public.printings(id),
  commander_art text check (length(commander_art) <= 300),
  life int check (life between -999 and 999),
  primary key (game_id, seat)
);
create unique index if not exists game_seats_one_per_player on public.game_seats (game_id, user_id) where user_id is not null;
create index if not exists game_seats_user_idx on public.game_seats (user_id);
create index if not exists game_seats_printing_idx on public.game_seats (commander_printing);

-- Is this player at that table (host or seated)?
create or replace function app.in_game(viewer uuid, g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.games where id = g and host = viewer)
      or exists (select 1 from public.game_seats where game_id = g and user_id = viewer);
$$;
revoke execute on function app.in_game(uuid, uuid) from public, anon;
-- The row rules below run these as the signed-in player (schema app is not exposed by the API).
grant execute on function app.in_game(uuid, uuid) to authenticated;
grant execute on function app.is_friend(uuid, uuid) to authenticated;

alter table public.games enable row level security;
alter table public.game_seats enable row level security;
drop policy if exists at_table on public.games;
-- The host is checked on the row itself: in_game can't see a row that is still being inserted, so saving a game (insert … returning) was refused.
create policy at_table on public.games for select to authenticated using (host = (select auth.uid()) or app.in_game((select auth.uid()), id));
drop policy if exists host_saves on public.games;
create policy host_saves on public.games for insert to authenticated with check (host = (select auth.uid()));
drop policy if exists at_table on public.game_seats;
create policy at_table on public.game_seats for select to authenticated using (app.in_game((select auth.uid()), game_id));
-- The host writes the seats when saving; a seat they fill with an account must be theirs or a friend's.
drop policy if exists host_seats on public.game_seats;
create policy host_seats on public.game_seats for insert to authenticated
  with check (
    exists (select 1 from public.games g where g.id = game_id and g.host = (select auth.uid()))
    and (user_id is null or user_id = (select auth.uid()) or app.is_friend((select auth.uid()), user_id))
  );
-- Claiming a seat goes through game_claim.

-- What the join page shows (no sign-in needed): the game and its seats, for 7 days after it was played.
create or replace function public.game_preview(p_id uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', g.id, 'played_at', g.played_at, 'minutes', g.minutes, 'players', g.players, 'winner_seat', g.winner_seat,
    'host', (select coalesce(p.username, p.display_name) from public.profiles p where p.id = g.host),
    'seats', (select json_agg(json_build_object(
        'seat', s.seat, 'name', s.name, 'commander', s.commander_name, 'art', s.commander_art, 'life', s.life,
        'claimed', s.user_id is not null, 'mine', s.user_id = auth.uid(),
        'username', (select p.username from public.profiles p where p.id = s.user_id)
      ) order by s.seat) from public.game_seats s where s.game_id = g.id))
  from public.games g
  where g.id = p_id and (g.played_at > now() - interval '7 days' or app.in_game(auth.uid(), g.id));
$$;
revoke execute on function public.game_preview(uuid) from public;
grant execute on function public.game_preview(uuid) to anon, authenticated;

-- Take your seat. Returns the other accounts at the table (to add them as friends).
create or replace function public.game_claim(p_id uuid, p_seat int) returns table (id uuid, username text, display_name text)
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if not exists (select 1 from public.games where games.id = p_id and played_at > now() - interval '7 days') then
    raise exception 'This game can no longer be joined' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.game_seats s where s.game_id = p_id and s.user_id = me) then
    update public.game_seats set user_id = me where game_id = p_id and seat = p_seat and user_id is null;
    if not found then raise exception 'That seat is taken' using errcode = '42501'; end if;
  end if;
  return query
    select u.uid, p.username, coalesce(p.display_name, '')
    from (select s.user_id as uid from public.game_seats s where s.game_id = p_id and s.user_id is not null and s.user_id <> me
          union select g.host from public.games g where g.id = p_id and g.host <> me) u
    left join public.profiles p on p.id = u.uid;
end $$;
revoke execute on function public.game_claim(uuid, int) from public, anon;
grant execute on function public.game_claim(uuid, int) to authenticated;

-- Your last game (Profile › Last game).
create or replace function public.my_last_game()
returns table (id uuid, played_at timestamptz, winner_name text, winner_is_me boolean, my_commander text)
language sql stable security definer set search_path = '' as $$
  select g.id, g.played_at,
    (select s.name from public.game_seats s where s.game_id = g.id and s.seat = g.winner_seat),
    exists (select 1 from public.game_seats s where s.game_id = g.id and s.seat = g.winner_seat and s.user_id = auth.uid()),
    (select s.commander_name from public.game_seats s where s.game_id = g.id and s.user_id = auth.uid())
  from public.games g where app.in_game(auth.uid(), g.id)
  order by g.played_at desc limit 1;
$$;
revoke execute on function public.my_last_game() from public, anon;
grant execute on function public.my_last_game() to authenticated;
