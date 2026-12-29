---
type: object
description: la partita in corso sul telefono e quella salvata
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/features/play/gameReducer.ts
---

# Partita

Due cose diverse: `Game`, la partita in corso, solo sul telefono; `games` e `game_seats`, la partita finita e salvata, che gli altri aprono dal QR.

## Perché è fatto così

Il tavolo deve funzionare senza rete e senza account, quindi vive nel dispositivo e si salva a ogni tocco. Solo alla fine, e solo se chi ospita lo chiede, diventa una partita condivisa.

## Forma

- Partita in corso: `app/src/features/play/gameReducer.ts:22` `Game`, regole in `app/src/features/play/gameReducer.ts:108` `gameReducer`
- Fuori gioco e vincitore: `app/src/features/play/gameReducer.ts:86` `isOut`, `app/src/features/play/gameReducer.ts:159` `winner`
- Copia locale: `app/src/features/play/store.ts:9` `omiku.game`
- Partita salvata: `supabase/aggiorna-omiku-partite.sql:5` `games`, `supabase/aggiorna-omiku-partite.sql:16` `game_seats`
- Salvataggio: `app/src/services/omiku/games.ts:11` `saveGame`

## Collegato a

- **usa:** [mazzo](../mazzi/mazzo.md) e [catalogo](../carte/catalogo.md) per il comandante, [amicizia](amicizia.md) per i posti
- **mostra:** gli [scambi](scambio.md) concordati con chi è al tavolo

## Problemi noti (letti nel codice, non provati)

- Un comandante scelto con la ricerca o la scansione può non essere in catalogo. `commander_printing` lo richiede (`supabase/aggiorna-omiku-partite.sql:22` `commander_printing`) e `saveGame` non chiama `ensureInCatalog`: il salvataggio fallisce e lascia una partita senza posti.
- `minutes` accetta al massimo 1440 (`supabase/aggiorna-omiku-partite.sql:9` `minutes`): una partita ripresa dopo più di un giorno non si salva.

## Se lo cambi

- **Colpisce:** cambiare la forma di `Game` tocca le partite già salvate sui telefoni: `store.ts` le rilegge senza controllarle. Cambiare `game_seats` tocca `saveGame`, `game_preview` e `game_claim`.
- **Non colpisce:** punti vita e segnalini della partita salvata: si conserva solo il punteggio finale.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Play, tavolo, partita, riepilogo | creano e aggiornano |
| `/join/<id>` | mostra e assegna il posto |
| Profile | ultima partita |

## Fonte

- [gameReducer.ts](../../../app/src/features/play/gameReducer.ts), [games.ts](../../../app/src/services/omiku/games.ts), [aggiorna-omiku-partite.sql](../../../supabase/aggiorna-omiku-partite.sql)
