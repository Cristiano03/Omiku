---
type: process
description: la fotocamera legge una carta e la aggiunge dove hai scelto
universe: live
status: verified
verified: 2027-01-01, 8c0c9cf
consumes: [../oggetti/carte/catalogo.md]
produces: [../oggetti/carte/copia.md, ../oggetti/carte/desiderio.md, ../oggetti/mazzi/mazzo.md, ../oggetti/giocatori/partita.md]
---

# Scansionare una carta

La fotocamera legge una carta e la aggiunge alla collezione, ai desideri, a un mazzo o a un posto del tavolo.

## Entra, succede, esce

Immagine della fotocamera → nome e riga in basso letti come testo → stampa di Scryfall → salvataggio.

## Perché è fatto così

La lettura avviene sul telefono: nessuna foto lascia il dispositivo. Il motore pesa alcuni MB e si scarica solo aprendo Scan. Se il nome o la stampa non sono sicuri, lo si dice invece di indovinare.

## Passi

1. Fotocamera posteriore: `app/src/features/scan/useCamera.ts:6` `useCamera`
2. Ritaglio e lettura: `app/src/features/scan/ocr.ts:57` `readCard`
3. Dal testo alla stampa: `app/src/features/scan/match.ts:8` `matchScan`, `app/src/features/scan/recognize.ts:63` `pickPrinting`
4. Salvataggio nella destinazione, con annulla: `app/src/features/scan/ScanPage.tsx:174` `add`
5. Elenco della sessione: `app/src/features/scan/session.ts:20` `addScanned`

Con destinazione "mazzo" la carta entra prima in collezione e poi nel mazzo: due chiamate. Se la seconda fallisce, la copia resta in collezione.

In continuo, la stessa carta ancora inquadrata non si aggiunge due volte: i 5 secondi si contano dall'ultima volta che è stata vista.

## Se lo cambi

- **Colpisce:** le zone della carta e le soglie sono provate da `recognize.test.ts`. La regola di sicurezza in `firebase.json` permette lo scaricamento del motore: un altro fornitore va aggiunto lì.
- **Non colpisce:** `npm test`, che prova solo il database.

## Fonte

- [ScanPage.tsx](../../app/src/features/scan/ScanPage.tsx), [recognize.ts](../../app/src/features/scan/recognize.ts)
