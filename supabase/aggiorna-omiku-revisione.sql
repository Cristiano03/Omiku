-- Omiku · Fixes from the code review. Run it in Supabase › SQL Editor after all the other aggiorna-omiku-*.sql, and run
-- aggiorna-omiku-scambi.sql again too (its functions changed). Safe to run again. Needed before publishing the app that uses it.

-- 1. A reserved copy always belongs to the deck's owner: checked on every change, not only when the quantity changes.
create or replace trigger t_assign before insert or update on public.deck_assignments for each row execute function public.chk_assign();

-- 2. Nobody can fill the database: history is written only by app.log, and the Omiku tables get a limit per account.
drop policy if exists own_insert on public.transactions;
revoke insert on public.transactions from authenticated;
-- The second argument is the column with the account, when it isn't user_id.
create or replace function app.quota() returns trigger language plpgsql security definer set search_path = public as $$
declare n int; lim int := tg_argv[0]::int; col text := coalesce(tg_argv[1], 'user_id');
begin
  if tg_table_name = 'deck_cards' then select count(*) into n from deck_cards where deck_id=new.deck_id;
  else execute format('select count(*) from %I where %I=$1', tg_table_name, col) into n using (to_jsonb(new)->>col)::uuid; end if;
  if n >= lim then raise exception 'Limite raggiunto: al massimo % righe', lim using errcode='PT400'; end if;
  return new;
end $$;
create or replace trigger q_deck_posts before insert on public.deck_posts for each row execute function app.quota('1000');
create or replace trigger q_deck_comments before insert on public.deck_comments for each row execute function app.quota('5000');
create or replace trigger q_games before insert on public.games for each row execute function app.quota('3000', 'host');
create or replace trigger q_exchanges before insert on public.exchanges for each row execute function app.quota('2000', 'from_user');

-- 3. Saves a finished game with its seats, all or nothing. Row rules still apply (it runs as the signed-in player).
create or replace function public.game_save(p jsonb) returns uuid language plpgsql set search_path = '' as $$
declare g uuid;
begin
  insert into public.games (played_at, minutes, players, winner_seat)
    values ((p->>'played_at')::timestamptz, least((p->>'minutes')::int, 1440), jsonb_array_length(p->'seats'), (p->>'winner_seat')::int) returning id into g;
  insert into public.game_seats (game_id, seat, name, user_id, commander_name, commander_printing, commander_art, life)
    select g, n - 1, left(s->>'name', 24), (s->>'user_id')::uuid, s->>'commander_name', (s->>'commander_printing')::uuid, s->>'commander_art', (s->>'life')::int
    from jsonb_array_elements(p->'seats') with ordinality as x(s, n);
  return g;
end $$;

-- 4. Moves every copy of a card to another deck (as a normal card there), all or nothing. It leaves the first deck before it
-- joins the second, so the copy you own is free to follow it.
create or replace function public.deck_move_card(p_from bigint, p_to bigint, p_oracle uuid, p_commander boolean default false) returns void
language plpgsql set search_path = public as $$
declare c deck_cards;
begin
  if p_from = p_to then perform app.fail('PT400', 'Stesso mazzo'); end if;
  perform app.lock_deck(least(p_from, p_to)); perform app.lock_deck(greatest(p_from, p_to)); -- same order for everyone: no deadlock
  select * into c from deck_cards where deck_id = p_from and oracle_id = p_oracle and is_commander = p_commander;
  if not found then perform app.fail('PT404', 'Carta non nel mazzo'); end if;
  perform deck_change_card(p_from, p_oracle, -c.qty, c.is_commander);
  perform deck_change_card(p_to, p_oracle, c.qty, false, c.printing_id);
end $$;

-- 11. A list into the wishlist, all or nothing: [{"oracle_id": "…", "qty": 2}, …], one entry per card.
create or replace function public.wishlist_add_many(p jsonb) returns void language plpgsql set search_path = public as $$
declare x jsonb;
begin
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 3000 then perform app.fail('PT400', 'Lista non valida'); end if;
  for x in select * from jsonb_array_elements(p) loop
    perform app.upsert_wish((x->>'oracle_id')::uuid, app.int(x->'qty'), 'add');
  end loop;
end $$;

revoke execute on function public.game_save(jsonb), public.deck_move_card(bigint, bigint, uuid, boolean), public.wishlist_add_many(jsonb) from public, anon;
grant execute on function public.game_save(jsonb), public.deck_move_card(bigint, bigint, uuid, boolean), public.wishlist_add_many(jsonb) to authenticated;
