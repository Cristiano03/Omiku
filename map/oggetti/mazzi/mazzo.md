---
type: object
description: un mazzo Commander, la sua lista e le sue impostazioni
cluster: mazzi
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/decks.ts
---

# Mazzo

`decks` più `deck_cards` nel database, `Deck` e `DeckSummary` nell'app: la lista desiderata e le impostazioni.

## Perché è fatto così

Il mazzo dice che cosa vuoi giocare, anche se è incompleto. Curva, ruoli, bracket stimato e carte mancanti si calcolano ogni volta dalla lista e non si salvano, così non possono restare indietro.

## Forma

- Mazzo e carte: `supabase/schema.sql:23` `decks`, `supabase/schema.sql:29` `deck_cards`
- Colonne di Omiku, tra cui `visibility`, che parte da `friends`: `supabase/aggiorna-omiku-mazzi.sql:6` `visibility`
- Massimo due comandanti, una copia ciascuno: `supabase/schema.sql:503` `deck_change_card`
- Lettura completa: `app/src/services/omiku/decks.ts:160` `getDeck`
- Piano di gioco, JSON dentro un testo: `app/src/services/omiku/decks.ts:232` `readPlan`
- Calcoli puri: `app/src/features/decks/deckStats.ts:77` `estimateBracket`, `app/src/features/decks/deckStats.ts:88` `missingCards`
- L'app crea solo mazzi fisici: `app/src/services/omiku/decks.ts:277` `createDeck`

## Collegato a

- **appartiene a:** un account
- **possiede:** [copie riservate](copia-riservata.md), post, mi piace e commenti del [feed](../giocatori/feed.md)
- **somiglia a, ma non è:** il mazzo di un altro giocatore, che arriva da `player_deck` con la stessa forma ma `physical: false`

## Se lo cambi

- **Colpisce:** `deck_get` con `deckRow` e `cardRow`; le quattro altre letture che descrivono un mazzo (`decks_list`, `player_decks`, `player_deck`, `feed`); duplica e clona, che copiano i campi uno a uno; `refreshDecks`.
- **Colpisce anche** `visibility`: la regola è riscritta in `app.can_see_deck`, `player_profile`, `player_decks`, `player_deck` e `feed`. Vanno cambiate insieme. Con il profilo su "Solo io" nessuna mostra i mazzi, qualunque sia la `visibility`.
- **Non colpisce:** le copie della collezione: eliminare un mazzo le libera, non le cancella.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Decks, pagina del mazzo, modifica, dettagli, Missing, Swaps | leggono e modificano |
| Home, Play, profilo | leggono la lista |
| Amici e feed | leggono secondo la visibilità |

## Fonte

- [decks.ts](../../../app/src/services/omiku/decks.ts), [deckStats.ts](../../../app/src/features/decks/deckStats.ts), [aggiorna-omiku-mazzi.sql](../../../supabase/aggiorna-omiku-mazzi.sql)
