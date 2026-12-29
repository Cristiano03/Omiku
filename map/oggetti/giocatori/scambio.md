---
type: object
description: scambi, regali e prestiti tra amici
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/exchanges.ts
---

# Scambio, regalo, prestito

`exchanges` ed `exchange_items`, `Exchange` nell'app: un solo oggetto con tre `kind`: `trade`, `gift`, `loan`.

## Perché è fatto così

Le carte cambiano proprietario solo quando entrambi sono d'accordo. L'app può leggere le righe ma non scriverle: ogni passaggio è una funzione che controlla chi sei, di chi è il turno e se le carte ci sono ancora. I passaggi sono nel processo [scambiare](../../processi/scambiare.md).

## Forma

- Stati possibili: `supabase/aggiorna-omiku-scambi.sql:14` `status`
- Carte, con `item_id` senza vincolo verso la collezione: `supabase/aggiorna-omiku-scambi.sql:28` `item_id`
- Spostamento delle copie: `supabase/aggiorna-omiku-scambi.sql:49` `app.move_copies`
- Forma nell'app: `app/src/services/omiku/exchanges.ts:41` `Exchange`
- Che cosa aspetta te: `app/src/services/omiku/exchanges.ts:134` `needsMe`

## Collegato a

- **lega:** due amici ([amicizia](amicizia.md)) e le loro [copie](../carte/copia.md)
- **somiglia a, ma non è:** "Swaps" di un mazzo, che sostituisce una carta mancante con una tua

## Se lo cambi

- **Colpisce:** gli stati e i tipi sono scritti sia nel database sia negli elenchi di `exchanges.ts`; `stateOf` e `needsMe` li interpretano; la richiesta di scambio al tavolo di gioco.
- **Non colpisce:** la collezione finché lo stato non diventa `done`. Un prestito non la tocca mai.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Friends, Exchanges | crea e fa avanzare |
| Tavolo e riepilogo della partita | propone "Swap now" |

## Fonte

- [exchanges.ts](../../../app/src/services/omiku/exchanges.ts), [aggiorna-omiku-scambi.sql](../../../supabase/aggiorna-omiku-scambi.sql)
