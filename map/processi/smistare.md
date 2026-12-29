---
type: process
description: le carte nuove finiscono in un mazzo o restano disponibili
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/carte/copia.md, ../oggetti/mazzi/mazzo.md, ../oggetti/app/dati-sul-dispositivo.md]
produces: [../oggetti/mazzi/mazzo.md, ../oggetti/mazzi/copia-riservata.md, ../oggetti/app/dati-sul-dispositivo.md]
---

# Smistare le carte nuove

Ogni copia nuova va in un mazzo o resta disponibile.

## Entra, succede, esce

Copie aggiunte negli ultimi 14 giorni e in nessun mazzo → una scelta per carta → carta nel mazzo, oppure segnata come tenuta da parte.

## Perché è fatto così

La coda non è salvata: si ricalcola da collezione e mazzi. Solo la scelta "resta disponibile" va ricordata, e per ora sta sul dispositivo: su un altro telefono la carta ricompare.

## Passi

1. Coda: `app/src/features/decks/sortStore.ts:45` `cardsToSort`
2. Mazzi adatti per colore: `app/src/features/decks/sortStore.ts:42` `decksFor`
3. Nel mazzo: `app/src/features/decks/SortTrayPage.tsx:72` `into`, che chiama `supabase/schema.sql:598` `deck_add_items`
4. Tenuta da parte: `app/src/features/decks/sortStore.ts:26` `keepAvailable`

## Se lo cambi

- **Colpisce:** il numero di carte nuove nella pagina Decks, calcolato con la stessa funzione.
- **Non colpisce:** la quantità in collezione: smistare riserva, non sposta.

## Fonte

- [sortStore.ts](../../app/src/features/decks/sortStore.ts), [SortTrayPage.tsx](../../app/src/features/decks/SortTrayPage.tsx)
