---
type: object
description: carte e stampe condivise, scritte solo dal database
cluster: carte
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: supabase/schema.sql
---

# Catalogo (carte e stampe)

I dati delle carte condivisi da tutti gli utenti: `cards` è la carta, `printings` è la singola stampa.

## Perché è fatto così

Tutti vedono lo stesso catalogo, quindi nessun utente deve poterlo falsare. L'app manda solo identificativi e il database scarica da Scryfall nomi, immagini, legalità e prezzi.

## Forma

- Carta, chiave `oracle_id`: `supabase/schema.sql:11` `cards`
- Stampa, chiave `id`, con prezzi in euro: `supabase/schema.sql:14` `printings`
- Scrittura da Scryfall: `supabase/schema.sql:255` `app.catalog_save`
- Aggiunta, massimo 75 per volta e 120 richieste al minuto: `supabase/schema.sql:287` `catalog_fetch`
- Aggiornamento dei prezzi: `supabase/schema.sql:302` `catalog_refresh`
- Lato app: `app/src/services/omiku/collection.ts:106` `ensureInCatalog`

## Collegato a

- **possiede:** le stampe di ogni carta
- **usato da:** [copia](copia.md), [desiderio](desiderio.md), [mazzo](../mazzi/mazzo.md), [profilo](../giocatori/profilo.md) (carta del cuore), [partita](../giocatori/partita.md) (comandante), [scambio](../giocatori/scambio.md)
- **somiglia a, ma non è:** `Card` in `app/src/services/scryfall/mappers.ts`, che arriva da Scryfall direttamente nel browser e può non essere ancora in catalogo

## Se lo cambi

- **Colpisce:** ogni salvataggio che indica una stampa: va prima chiamato `ensureInCatalog`, altrimenti il database rifiuta la riga. Colpisce anche tutte le funzioni che leggono `image_small` o i prezzi.
- **Non colpisce:** ricerca e pagina della carta, che leggono Scryfall senza passare dal catalogo.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Home, aggiorna prezzi | chiede `catalog_refresh` per le stampe possedute |
| Tutte le liste | leggono nome, immagine e prezzo |

## Fonte

- [schema.sql](../../../supabase/schema.sql), [collection.ts](../../../app/src/services/omiku/collection.ts)
