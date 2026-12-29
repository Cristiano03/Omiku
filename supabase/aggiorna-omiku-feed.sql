-- Omiku · Feed, likes and comments (step 11b). Run it once in Supabase › SQL Editor, after aggiorna-omiku-amici.sql. Safe to run again.
-- Everything hangs on a deck, and follows the deck's visibility: whoever may see the deck may see, like and comment it.

-- 1. Who may see a deck: its owner; everyone if published; friends if "friends". Never hidden or archived decks, nor those of a player with "Only me" privacy.
create or replace function app.can_see_deck(viewer uuid, deck bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.decks d where d.id = deck and not d.archived
      and (d.user_id = viewer or (not app.is_private(d.user_id)
        and (d.visibility = 'published' or (d.visibility = 'friends' and app.is_friend(viewer, d.user_id)))))
  );
$$;
revoke execute on function app.can_see_deck(uuid, bigint) from public, anon;
-- The row rules below call it as the signed-in player: they need to be allowed to run it (the API doesn't expose schema app).
grant usage on schema app to authenticated;
grant execute on function app.can_see_deck(uuid, bigint) to authenticated;

-- 2. Posts: the owner's message about their deck ("Finally finished my Yuriko list…").
create table if not exists public.deck_posts (
  id bigint generated always as identity primary key,
  deck_id bigint not null references public.decks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists deck_posts_deck_idx on public.deck_posts (deck_id, created_at desc);
create index if not exists deck_posts_user_idx on public.deck_posts (user_id);
alter table public.deck_posts enable row level security;
drop policy if exists see on public.deck_posts;
create policy see on public.deck_posts for select to authenticated using (app.can_see_deck((select auth.uid()), deck_id));
drop policy if exists post_own_deck on public.deck_posts;
create policy post_own_deck on public.deck_posts for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.decks d where d.id = deck_id and d.user_id = (select auth.uid())));
drop policy if exists delete_own on public.deck_posts;
create policy delete_own on public.deck_posts for delete to authenticated using (user_id = (select auth.uid()));

-- 3. Likes: one per player per deck.
create table if not exists public.deck_likes (
  deck_id bigint not null references public.decks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deck_id, user_id)
);
create index if not exists deck_likes_user_idx on public.deck_likes (user_id);
alter table public.deck_likes enable row level security;
drop policy if exists see on public.deck_likes;
create policy see on public.deck_likes for select to authenticated using (app.can_see_deck((select auth.uid()), deck_id));
drop policy if exists like_visible on public.deck_likes;
create policy like_visible on public.deck_likes for insert to authenticated
  with check (user_id = (select auth.uid()) and app.can_see_deck((select auth.uid()), deck_id));
drop policy if exists unlike_own on public.deck_likes;
create policy unlike_own on public.deck_likes for delete to authenticated using (user_id = (select auth.uid()));

-- 4. Comments: anyone who may see the deck; the author deletes their own, the deck owner may delete any on their deck.
create table if not exists public.deck_comments (
  id bigint generated always as identity primary key,
  deck_id bigint not null references public.decks(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists deck_comments_deck_idx on public.deck_comments (deck_id, created_at desc);
create index if not exists deck_comments_user_idx on public.deck_comments (user_id);
alter table public.deck_comments enable row level security;
drop policy if exists see on public.deck_comments;
create policy see on public.deck_comments for select to authenticated using (app.can_see_deck((select auth.uid()), deck_id));
drop policy if exists comment_visible on public.deck_comments;
create policy comment_visible on public.deck_comments for insert to authenticated
  with check (user_id = (select auth.uid()) and app.can_see_deck((select auth.uid()), deck_id));
drop policy if exists delete_own_or_deck on public.deck_comments;
create policy delete_own_or_deck on public.deck_comments for delete to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.decks d where d.id = deck_id and d.user_id = (select auth.uid())));

-- 5. The feed: your friends' visible decks and yours, newest first (a new post or an edit brings a deck back up).
create or replace function public.feed(p_before timestamptz default null)
returns table (deck_id bigint, deck_name text, cards int, ci text[], commanders text, box_color text, bracket smallint, playstyle text,
  art_printing_id uuid, art text, author_id uuid, username text, display_name text, card_color text,
  body text, at timestamptz, likes int, liked boolean, comments int)
language sql stable security definer set search_path = '' as $$
  select d.id, d.name,
    (select coalesce(sum(qty), 0)::int from public.deck_cards where deck_id = d.id),
    coalesce((select array_agg(distinct x order by x) from public.deck_cards dc join public.cards c on c.oracle_id = dc.oracle_id,
      unnest(c.color_identity) x where dc.deck_id = d.id and dc.is_commander), '{}'),
    coalesce((select string_agg(c.name, ' + ' order by c.name) from public.deck_cards dc join public.cards c on c.oracle_id = dc.oracle_id
      where dc.deck_id = d.id and dc.is_commander), ''),
    d.box_color, d.bracket, d.playstyle, pr.id, pr.image_small,
    d.user_id, p.username, coalesce(p.display_name, ''), p.card_color,
    post.body, greatest(d.updated_at, post.created_at),
    (select count(*)::int from public.deck_likes l where l.deck_id = d.id),
    exists (select 1 from public.deck_likes l where l.deck_id = d.id and l.user_id = auth.uid()),
    (select count(*)::int from public.deck_comments c where c.deck_id = d.id)
  from public.decks d
  left join public.profiles p on p.id = d.user_id
  left join lateral (select dp.body, dp.created_at from public.deck_posts dp where dp.deck_id = d.id order by dp.created_at desc limit 1) post on true
  left join lateral (select pp.id, pp.image_small from public.deck_cards dc join public.printings pp on pp.oracle_id = dc.oracle_id
    where dc.deck_id = d.id and dc.is_commander order by (pp.id = dc.printing_id) desc nulls last limit 1) pr on true
  where auth.uid() is not null and not d.archived
    and (d.user_id = auth.uid() or (d.visibility in ('friends', 'published') and app.is_friend(auth.uid(), d.user_id) and not app.is_private(d.user_id)))
    and (p_before is null or greatest(d.updated_at, post.created_at) < p_before)
  order by greatest(d.updated_at, post.created_at) desc
  limit 30;
$$;

-- 6. Likes and comments of one deck (deck page).
create or replace function public.deck_social(p_deck bigint)
returns table (likes int, liked boolean, comments int)
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.deck_likes where deck_id = p_deck),
    exists (select 1 from public.deck_likes where deck_id = p_deck and user_id = auth.uid()),
    (select count(*)::int from public.deck_comments where deck_id = p_deck)
  where app.can_see_deck(auth.uid(), p_deck);
$$;

-- 7. The comments of a deck, oldest first, with who wrote them.
create or replace function public.deck_comments_list(p_deck bigint)
returns table (id bigint, user_id uuid, username text, display_name text, body text, created_at timestamptz, is_author boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, c.user_id, p.username, coalesce(p.display_name, ''), c.body, c.created_at,
    c.user_id = d.user_id, c.user_id = auth.uid()
  from public.deck_comments c join public.decks d on d.id = c.deck_id left join public.profiles p on p.id = c.user_id
  where c.deck_id = p_deck and app.can_see_deck(auth.uid(), p_deck)
  order by c.created_at;
$$;

revoke execute on function public.feed(timestamptz), public.deck_social(bigint), public.deck_comments_list(bigint) from public, anon;
grant execute on function public.feed(timestamptz), public.deck_social(bigint), public.deck_comments_list(bigint) to authenticated;
