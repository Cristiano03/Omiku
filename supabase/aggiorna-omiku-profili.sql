-- Omiku: player profile (Profile, Edit profile, Settings › Privacy). One row per account, created by the app on first visit.
-- For now each player reads and writes only their own row; Friends (step 11) will open it to friends.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 40),
  username text check (username ~ '^[a-z0-9_.]{3,20}$'),
  bio text check (length(bio) <= 200),
  color_identity text[] not null default '{}' check (color_identity <@ array['W','U','B','R','G']),
  card_color text check (card_color in ('white','blue','black','red','green')),
  pet_printing_id uuid references public.printings(id),
  pet_note text check (length(pet_note) <= 120),
  spotlight bigint[] not null default '{}' check (cardinality(spotlight) <= 3),
  privacy text not null default 'friends' check (privacy in ('public','friends','only_me')),
  friend_requests text not null default 'anyone' check (friend_requests in ('anyone','friends_of_friends','nobody')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_key on public.profiles (username);
create index if not exists profiles_pet_printing_idx on public.profiles (pet_printing_id);

alter table public.profiles enable row level security;
drop policy if exists own on public.profiles;
create policy own on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
