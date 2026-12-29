---
type: process
description: una lista di testo o un CSV diventa copie, desideri o carte di un mazzo
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/carte/catalogo.md]
produces: [../oggetti/carte/copia.md, ../oggetti/carte/desiderio.md, ../oggetti/mazzi/mazzo.md, ../oggetti/mazzi/copia-riservata.md]
---

# Importare una lista

Un testo o un CSV diventa copie, desideri o carte di un mazzo.

## Entra, succede, esce

Righe scritte dal giocatore → carte riconosciute e controllate → collezione, lista dei desideri o mazzo.

## Perché è fatto così

Riconoscere e salvare sono separati: prima si vede che cosa non è stato capito, poi si salva. In collezione e nei mazzi il salvataggio è una sola funzione del database: o entra tutta la lista o niente.

## Passi

1. La lista resta nella scheda del browser: `app/src/features/import/store.ts:24` `setDraft`
2. Testo o CSV diventano righe: `app/src/features/import/parse.ts:21` `parseText`, `app/src/features/import/parse.ts:92` `parseCsvExport`
3. Righe riconosciute su Scryfall, 75 per volta; le altre diventano dubbi da risolvere: `app/src/features/import/resolve.ts:21` `resolveLines`
4. Controllo della persona: `app/src/features/import/ReviewPage.tsx:35` `ReviewPage`
5. Carte in catalogo, poi salvataggio: `app/src/services/omiku/collection.ts:210` `importToCollection`, `app/src/services/omiku/collection.ts:220` `importToWishlist`, `app/src/services/omiku/decks.ts:309` `importToDeck`
6. Nel database: `supabase/schema.sql:659` `import_commit`

I desideri fanno eccezione: una chiamata per carta. Se una si interrompe, le precedenti restano salvate.

## Se lo cambi

- **Colpisce:** `import_commit` serve anche al vecchio sito e alle prove in `tests/`.
- **Non colpisce:** importare in un mazzo non aggiunge copie alla collezione: riserva quelle libere.

## Fonte

- [parse.ts](../../app/src/features/import/parse.ts), [resolve.ts](../../app/src/features/import/resolve.ts), [ReviewPage.tsx](../../app/src/features/import/ReviewPage.tsx)
