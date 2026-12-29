---
type: object
description: accesso, ospite e chi può salvare
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/features/auth/account.ts
---

# Account

La sessione di Supabase Auth vista dall'app, con quattro stati: `loading`, `new`, `guest`, `account`.

## Perché è fatto così

Si può guardare l'app senza account. Ogni salvataggio passa da `requireAccount`, che agli ospiti apre la richiesta di accesso. L'identificativo dell'utente è nella chiave di ogni lettura personale, così due account sullo stesso telefono non si mescolano.

## Forma

- Stati e ascolto della sessione: `app/src/features/auth/account.ts:22` `onAuthStateChange`
- Porta per i salvataggi: `app/src/features/auth/AccountNeeded.tsx:18` `requireAccount`
- Uscita, che cancella le copie locali: `app/src/features/auth/account.ts:62` `logOut`
- Eliminazione totale: `supabase/schema.sql:861` `account_delete`
- Identità nelle funzioni del database: `supabase/schema.sql:134` `app.uid`

## Collegato a

- **possiede:** collezione, mazzi, desideri, [profilo](profilo.md), amicizie, scambi, partite
- **somiglia a, ma non è:** il profilo, che è la parte visibile agli altri e può non esistere ancora

## Se lo cambi

- **Colpisce:** `account_delete`: cancella le copie riservate, poi l'utente, e conta su `on delete cascade` per tutto il resto. Una tabella nuova con dati personali deve averlo.
- **Colpisce anche** la password minima: l'app chiede 8 caratteri (`app/src/features/onboarding/Welcome.tsx:86` `password.length`, `app/src/features/onboarding/NewPassword.tsx:26` `password.length`), `docs/sicurezza.md` ne consiglia 10 nel pannello di Supabase. Se il pannello è a 10, il messaggio dell'app è sbagliato.
- **Non colpisce:** ricerca, pagina della carta e tavolo di gioco, che funzionano senza accesso.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Welcome | registra, accede, invia il link per la password |
| New password (`/new-password`) | si apre dal link nell'email e salva la nuova password; se il link è scaduto rimanda all'accesso |
| Settings | cambia email e password, esce, elimina |

Il link dell'email porta a `/new-password` solo se l'indirizzo del sito è tra i *Redirect URLs* di Supabase; altrimenti apre il *Site URL*. La schermata non è nel disegno Figma.

## Fonte

- [account.ts](../../../app/src/features/auth/account.ts), [client.ts](../../../app/src/services/omiku/client.ts)
