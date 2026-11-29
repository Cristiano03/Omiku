-- Omiku: impostazioni dei mazzi che la vecchia app non aveva. Solo colonne nuove con un valore predefinito:
-- nessun dato cambia e la vecchia app continua a funzionare. Le regole "own" esistenti valgono anche per queste.
alter table decks
  add column if not exists box_color text,
  add column if not exists pinned boolean not null default false,
  add column if not exists visibility text not null default 'friends',
  add column if not exists playstyle text,
  add column if not exists game_plan text,
  add column if not exists bracket smallint;

alter table decks
  add constraint decks_box_color check (box_color in ('blue','purple','red','green','gold','teal','slate','rose')),
  add constraint decks_visibility check (visibility in ('published','friends','hidden')),
  add constraint decks_playstyle_len check (length(playstyle) <= 200),
  add constraint decks_game_plan_len check (length(game_plan) <= 4000),
  add constraint decks_bracket check (bracket between 1 and 5);
