---
type: object
description: schema, regole di sicurezza e script di aggiornamento
cluster: app
universe: live
status: verified
verified: 2027-01-01, 8c0c9cf
entity: supabase/schema.sql
---

# Database

`supabase/schema.sql` è la base; gli script `aggiorna-omiku-*.sql` aggiungono ciò che serve a Omiku.

## Perché è fatto così

Non c'è un server: le regole stanno nel database. Ogni operazione su più tabelle è una sola funzione, quindi va tutta a buon fine o non cambia nulla. Le regole RLS decidono chi vede cosa.

## Forma

- Regole "solo le proprie righe": `supabase/schema.sql:109` `policy own`
- Funzioni interne, non chiamabili dall'app: `supabase/schema.sql:68` `create schema app`
- Codici di errore: `supabase/schema.sql:139` `app.fail`, tradotti in `app/src/services/omiku/client.ts:24` `backend`
- Permessi: `supabase/schema.sql:870` `revoke execute`

Gli script di Omiku **non sono dentro `schema.sql`**: un progetto nuovo ha bisogno di entrambi. L'ordine ricavato dalle dipendenze è:

1. `schema.sql`
2. `aggiorna-omiku-mazzi.sql`, una volta sola: i suoi vincoli danno errore se si ripete
3. `aggiorna-omiku-desideri.sql`
4. `aggiorna-omiku-profili.sql`
5. `aggiorna-omiku-amici.sql`
6. `aggiorna-omiku-feed.sql`, `aggiorna-omiku-scambi.sql`, `aggiorna-omiku-partite.sql`
7. `aggiorna-omiku-indici.sql`
8. `aggiorna-omiku-revisione.sql`

Funzioni rimaste dal vecchio sito, che Omiku non chiama: `collection_bulk_delete`, `collection_set_printings`, `deck_archive`, `deck_bulk_remove`, `deck_collect`, `deck_convert`, `deck_editions`, `my_oracles`, `stats`, `wishlist_list`, `wishlist_set_printing`, `wishlist_set_prices`. Alcune servono alle prove.

Sul progetto Supabase vero, amici, feed e partite coincidono con gli script (controllato il 2026-12-29). Gli appunti del progetto dicono che sono applicati anche profili e scambi: non ricontrollato.

## Collegato a

- **contiene:** tutte le tabelle delle altre schede
- **provato da:** `tests/supabase-schema.ts`, che carica tutti gli script nell'ordine qui sopra (`tests/pg-supabase.ts:12` `SCRIPTS`). Uno script nuovo va aggiunto a quell'elenco e a `docs/firebase-supabase.md`

## Se lo cambi

- **Colpisce:** il servizio dell'app che legge quella funzione, perché controlla la forma dei dati con zod; `npm test`.
- **Non colpisce:** il progetto Supabase, finché qualcuno non esegue lo script a mano.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| `app/src/services/omiku/` | unico punto dell'app che conosce tabelle e funzioni, salvo `account_delete` in Settings |

## Fonte

- [schema.sql](../../../supabase/schema.sql), [cambiare il database](../../processi/cambiare-il-database.md)
