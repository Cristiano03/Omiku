---
type: object
description: cache, copia offline e preferenze salvate nel browser
cluster: app
universe: live
status: verified
verified: 2027-01-01, 8c0c9cf
entity: app/src/data/db.ts
---

# Dati sul dispositivo

Tre posti diversi nel browser: la cache di TanStack Query, le copie offline in Dexie e piccole voci in `localStorage` e `sessionStorage`.

## Perché è fatto così

Il database è la verità. Offline si leggono le ultime copie, ma non si salva nulla: così non ci sono modifiche da riconciliare.

## Forma

- Copia offline di collezione, desideri e mazzi: `app/src/data/db.ts:23` `withSnapshot`, usata solo se manca la rete o il server non risponde: gli altri errori si vedono
- Rilettura dopo un cambio ai mazzi: `app/src/features/decks/data.ts:24` `refreshDecks`
- Rilettura dopo un cambio alla collezione: `app/src/features/collection/data.ts:34` `save`

| Voce | Dove resta | Contiene |
|---|---|---|
| `omiku.guest` | localStorage | scelta "senza account" |
| `omiku.prefs` | localStorage | tema, suoni, vibrazione |
| `omiku.game` | localStorage | [partita](../giocatori/partita.md) in corso |
| `omiku.kept.<utente>` | localStorage | carte lasciate fuori dal vassoio |
| `omiku.recentSearches` | localStorage | ultime ricerche |
| `omiku.import` | sessionStorage | lista in preparazione |
| `omiku.scanSession` | sessionStorage | carte scansionate ora |
| `omiku.join` | sessionStorage | posto da riprendere dopo l'accesso |

## Collegato a

- **copia:** [copie](../carte/copia.md), [desideri](../carte/desiderio.md), [mazzi](../mazzi/mazzo.md)
- **somiglia a, ma non è:** il service worker `app/public/sw.js`, che non salva nulla: rimuove quello del vecchio sito

## Se lo cambi

- **Colpisce:** cambiare la forma di `CopyGroup`, `WishEntry` o `Deck` tocca le copie offline già salvate, che si rileggono senza controllo. Una chiave di cache nuova che dipende dai mazzi va aggiunta a `refreshDecks`.
- **Non colpisce:** l'uscita dall'account cancella solo le copie offline: le voci di `localStorage` restano.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Tutte le liste personali | leggono da qui se manca la rete |

## Fonte

- [db.ts](../../../app/src/data/db.ts), [queryClient.ts](../../../app/src/app/queryClient.ts)
