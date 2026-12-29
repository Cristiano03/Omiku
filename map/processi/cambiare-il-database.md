---
type: process
description: una modifica allo schema arriva al progetto Supabase
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/app/database.md]
produces: [../oggetti/app/database.md]
---

# Cambiare il database

Una modifica allo schema arriva dal repository al progetto Supabase, a mano.

## Entra, succede, esce

Script SQL nel repository → eseguito nel SQL Editor → app pubblicata che lo usa.

## Perché è fatto così

Non c'è un sistema che tiene il conto degli script applicati. L'ordine è scritto nella scheda [database](../oggetti/app/database.md). Lo script va eseguito **prima** di pubblicare l'app che lo richiede.

## Passi

1. Uno script nuovo `supabase/aggiorna-omiku-<tema>.sql`, scritto per poter essere ripetuto
2. Tabella nuova: attivare RLS, dare i permessi, collegare l'utente con `on delete cascade`. Esempio: `supabase/aggiorna-omiku-feed.sql:19` `deck_posts`
3. Funzione `security definer`: `search_path` fissato e `revoke execute` da `public` e `anon`. Esempio: `supabase/aggiorna-omiku-partite.sql:78` `game_claim`
4. Servizio e schema zod in `app/src/services/omiku/`
5. Il nome dello script in `tests/pg-supabase.ts:12` `SCRIPTS` e nella guida, poi `npm test`
6. Esecuzione nel SQL Editor da parte di chi gestisce il progetto

## Se lo cambi

- **Colpisce:** la versione già pubblicata usa lo stesso database: togliere o rinominare una colonna la rompe subito.
- **Non colpisce:** nulla di pubblicato, finché lo script resta solo nel repository.

## Fonte

- [schema.sql](../../supabase/schema.sql), [firebase-supabase.md](../../docs/firebase-supabase.md)
