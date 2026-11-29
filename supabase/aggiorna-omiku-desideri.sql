-- Omiku: a wished card can remember the deck it is for ("For Yuriko Ninja" in the wishlist).
-- Additive and nullable: the old app ignores it. Deleting the deck keeps the wish.
alter table public.wishlist add column if not exists deck_id bigint references public.decks(id) on delete set null;
create index if not exists wishlist_deck_id_idx on public.wishlist(deck_id);
