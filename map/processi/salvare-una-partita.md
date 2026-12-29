---
type: process
description: la partita finita viene salvata e gli altri prendono il posto dal QR
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/giocatori/partita.md, ../oggetti/giocatori/account.md, ../oggetti/carte/catalogo.md]
produces: [../oggetti/giocatori/partita.md, ../oggetti/giocatori/amicizia.md]
---

# Salvare una partita e prendere posto

La partita sul telefono diventa una partita condivisa, e chi era al tavolo la fa propria dal QR.

## Entra, succede, esce

Partita finita sul telefono di chi ospita → partita e posti nel database → posti legati agli account.

## Perché è fatto così

Il QR si apre anche senza account, così chi non ha Omiku vede subito la sua partita. Per prendere un posto serve l'accesso. Dopo 7 giorni il link vale solo per chi era al tavolo.

## Passi

1. Salvataggio dal riepilogo: `app/src/features/play/RecapPage.tsx:31` `save`
2. Due scritture separate, partita e poi posti: `app/src/services/omiku/games.ts:11` `saveGame`
3. Anteprima pubblica: `supabase/aggiorna-omiku-partite.sql:60` `game_preview`
4. Scelta del posto, ricordata se prima serve accedere: `app/src/features/play/JoinPage.tsx:59` `pick`
5. Assegnazione: `supabase/aggiorna-omiku-partite.sql:77` `game_claim`
6. Richieste di amicizia a chi era al tavolo: `app/src/features/play/JoinPage.tsx:122` `sendFriendRequest`

I due casi in cui il salvataggio può fallire sono nella scheda [partita](../oggetti/giocatori/partita.md).

## Se lo cambi

- **Colpisce:** l'indirizzo `/join/<id>` sta nei QR già mostrati. `game_preview` è l'unica funzione di Omiku aperta a chi non ha un account: ogni campo aggiunto lì diventa pubblico per chi ha il link.
- **Non colpisce:** la partita in corso sul telefono, che resta anche se il salvataggio fallisce.

## Fonte

- [games.ts](../../app/src/services/omiku/games.ts), [JoinPage.tsx](../../app/src/features/play/JoinPage.tsx), [aggiorna-omiku-partite.sql](../../supabase/aggiorna-omiku-partite.sql)
