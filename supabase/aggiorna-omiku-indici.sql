-- Omiku · indici mancanti (segnalati da Supabase). Non cambia dati né permessi: rende più veloci le ricerche per carta.
-- Da incollare in Supabase › SQL Editor. Si può eseguire più volte.
create index if not exists collection_items_printing_idx on public.collection_items (printing_id);
create index if not exists deck_cards_oracle_idx on public.deck_cards (oracle_id);
create index if not exists deck_cards_printing_idx on public.deck_cards (printing_id);
create index if not exists wishlist_oracle_idx on public.wishlist (oracle_id);
create index if not exists wishlist_printing_idx on public.wishlist (printing_id);
create index if not exists transactions_user_idx on public.transactions (user_id);
