---
type: object
description: come ti vedono gli altri, privacy e colore dell'app
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/profile.ts
---

# Profilo

Una riga di `profiles` per account: nome, username, biografia, colore, carta del cuore, mazzi in evidenza, privacy.

## Perché è fatto così

La riga nasce al primo salvataggio, non alla registrazione: finché non c'è, l'app mostra valori predefiniti presi dall'email. Gli altri non leggono mai la tabella: passano da funzioni che controllano la privacy.

## Forma

- Tabella e limiti: `supabase/aggiorna-omiku-profili.sql:3` `profiles`
- Lettura con valori predefiniti: `app/src/services/omiku/profile.ts:55` `getProfile`
- Salvataggio, username già preso: `app/src/services/omiku/profile.ts:79` `saveProfile`
- Chi può vederlo: `supabase/aggiorna-omiku-amici.sql:44` `app.can_see_profile`
- Colore dell'app: `app/src/features/profile/data.ts:45` `useAppTheme`

## Collegato a

- **appartiene a:** [account](account.md)
- **usa:** [catalogo](../carte/catalogo.md) per la carta del cuore
- **somiglia a, ma non è:** le preferenze del dispositivo (suoni, vibrazione), che stanno nei [dati sul dispositivo](../app/dati-sul-dispositivo.md)

## Problema noto (letto nel codice, non provato)

La decisione presa è che con "Solo io" nessuno veda niente. Ma `app.can_see_deck`, `player_decks`, `player_deck` e `feed` guardano solo la `visibility` del mazzo: gli amici continuano a vedere i mazzi, e quelli pubblicati li vede chiunque abbia un account.

## Se lo cambi

- **Colpisce:** `row` in `profile.ts` e `saveProfile`, che riscrive tutti i campi; `player_profile`; nome e colore in amici, scambi, feed e partite. `THEMES` è usato da quattro servizi.
- **Colpisce anche** `privacy`: con `only_me` spariscono ricerca, profilo e collezione, ma **non** i mazzi, che seguono la propria `visibility`.
- **Non colpisce:** ciò che vedi tu del tuo account.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Profile, Edit profile, Settings | leggono e modificano |
| Pagina di un giocatore | legge con `player_profile` |

## Fonte

- [profile.ts](../../../app/src/services/omiku/profile.ts), [aggiorna-omiku-profili.sql](../../../supabase/aggiorna-omiku-profili.sql)
