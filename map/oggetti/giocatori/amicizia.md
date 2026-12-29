---
type: object
description: richieste e amicizie, da cui dipende che cosa vedono gli altri
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/friends.ts
---

# Amicizia

Una riga di `friendships` per coppia, `pending` finché l'altro non accetta. Nell'app è `Person` con una `relation`.

## Perché è fatto così

È la chiave che apre i dati degli altri. Le tabelle restano "solo le proprie righe": un amico vede qualcosa solo attraverso funzioni che controllano prima `app.is_friend`. Una coppia ha una sola riga, qualunque sia il verso.

## Forma

- Tabella e coppia unica: `supabase/aggiorna-omiku-amici.sql:6` `friendships`, `supabase/aggiorna-omiku-amici.sql:16` `friendships_pair_key`
- Il controllo: `supabase/aggiorna-omiku-amici.sql:29` `app.is_friend`
- Richiesta, che accetta se l'altro l'aveva già mandata: `supabase/aggiorna-omiku-amici.sql:77` `friend_request`
- Collezione di un amico: `supabase/aggiorna-omiku-amici.sql:184` `friend_collection`
- Forma nell'app: `app/src/services/omiku/friends.ts:10` `Person`

## Collegato a

- **lega:** due [account](account.md)
- **serve a:** [scambio](scambio.md), [feed](feed.md), posti di una [partita](partita.md), visibilità dei [mazzi](../mazzi/mazzo.md)

## Se lo cambi

- **Colpisce:** tutte le funzioni che chiamano `app.is_friend`, negli script amici, feed, scambi e partite.
- **Non colpisce:** gli scambi già aperti: `exchange_act` non ricontrolla l'amicizia, quindi si possono concludere anche dopo averla tolta.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Friends | cerca, invita, accetta, toglie |
| Join | propone di aggiungere chi era al tavolo |

## Fonte

- [friends.ts](../../../app/src/services/omiku/friends.ts), [aggiorna-omiku-amici.sql](../../../supabase/aggiorna-omiku-amici.sql)
