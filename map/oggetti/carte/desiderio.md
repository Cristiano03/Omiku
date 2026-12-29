---
type: object
description: una carta che vuoi, con quantità e stampa facoltativa
cluster: carte
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/collection.ts
---

# Desiderio

Una voce di `wishlist`, `WishEntry` nell'app: una sola per carta e per utente.

## Perché è fatto così

Ragiona per carta, non per stampa: `printing_id` vuoto vuol dire "qualsiasi", e l'app mostra la stampa più economica che conosce. Può ricordare per quale mazzo serve; se il mazzo viene eliminato, il desiderio resta.

## Forma

- Tabella, unica per utente e carta: `supabase/schema.sql:37` `wishlist`
- Mazzo di destinazione: `supabase/aggiorna-omiku-desideri.sql:3` `deck_id`
- Lettura con la stampa più economica: `app/src/services/omiku/collection.ts:146` `listWishlist`
- "Got it", copia in collezione e desiderio che scende insieme: `supabase/schema.sql:789` `wishlist_purchase`
- Mancanti di un mazzo: `app/src/services/omiku/decks.ts:342` `missingToWishlist`

## Collegato a

- **appartiene a:** un account
- **usa:** [catalogo](catalogo.md), [mazzo](../mazzi/mazzo.md)
- **somiglia a, ma non è:** le carte mancanti di un mazzo, che si calcolano e non si salvano

## Se lo cambi

- **Colpisce:** pagina Wishlist, "Got it", scambi completati (tolgono ciò che hai ricevuto), suggerimenti dalle carte degli amici.
- **Non colpisce:** `wishlist_list`, `wishlist_set_printing` e `wishlist_set_prices`: le usa solo il [vecchio sito](../app/vecchio-sito.md).

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Collection, scheda Wishlist | legge e modifica |
| Search e Scan | aggiungono una copia |
| Missing | aggiunge le mancanti del mazzo |

## Fonte

- [collection.ts](../../../app/src/services/omiku/collection.ts), [aggiorna-omiku-desideri.sql](../../../supabase/aggiorna-omiku-desideri.sql)
