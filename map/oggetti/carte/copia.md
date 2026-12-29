---
type: object
description: una riga della collezione, cioè un gruppo di copie identiche
cluster: carte
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/collection.ts
---

# Copia della collezione

Una riga di `collection_items`, `CopyGroup` nell'app: copie identiche per stampa, lingua, finitura e condizione, con la loro quantità.

## Perché è fatto così

Copie uguali stanno in una riga sola, così aggiungere somma e cambiare stampa può unire due righe. Per questo l'`id` di una riga può sparire dopo una modifica.

## Forma

- Tabella e chiave di unicità: `supabase/schema.sql:20` `collection_items`
- La quantità non scende sotto le copie riservate: `supabase/schema.sql:59` `chk_item_qty`
- Aggiunta che somma: `supabase/schema.sql:341` `collection_add`
- Modifica che può unire le righe: `supabase/schema.sql:405` `collection_edit`
- Forma nell'app: `app/src/services/omiku/collection.ts:12` `CopyGroup`
- Salvataggio con avviso e rilettura: `app/src/features/collection/data.ts:34` `save`

## Collegato a

- **appartiene a:** un account
- **possiede:** le sue [copie riservate](../mazzi/copia-riservata.md)
- **somiglia a, ma non è:** la carta di un mazzo (`deck_cards`), che dice che cosa vuoi e non che cosa hai

## Se lo cambi

- **Colpisce:** `collection_list` e lo schema `listRow` dell'app, che devono restare uguali; filtri e totali della collezione; Home; il vassoio da smistare; gli [scambi](../giocatori/scambio.md), che ricordano `item_id` senza vincolo verso la riga.
- **Non colpisce:** la composizione dei mazzi: togliere una copia lascia la carta nel mazzo, che la mostra come mancante. Fa eccezione la stampa scelta, che segue la copia (`supabase/schema.sql:398` `app.follow_print`).

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Collection | legge, cambia quantità, modifica |
| Scan, Import, pagina della carta | aggiungono |
| Amici | leggono con `friend_collection` e `friend_items` |

## Fonte

- [collection.ts](../../../app/src/services/omiku/collection.ts), [schema.sql](../../../supabase/schema.sql)
