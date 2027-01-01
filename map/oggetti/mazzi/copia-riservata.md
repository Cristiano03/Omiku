---
type: object
description: il legame tra una copia che possiedi e il mazzo che la usa
cluster: mazzi
universe: live
status: verified
verified: 2027-01-01, 8c0c9cf
entity: supabase/schema.sql
---

# Copia riservata

Una riga di `deck_assignments`: quante copie di una riga della collezione sono impegnate in un mazzo. Nell'app si vede come `inDeck`, `inDecks` e `free`.

## Perché è fatto così

Una copia fisica sta in un mazzo solo. Il limite lo garantisce un trigger, valido anche con due richieste nello stesso momento, e non il codice dell'app. Le righe non si scrivono dall'app: `app.sync_deck` allinea ogni volta le copie a ciò che il mazzo chiede.

## Forma

- Tabella: `supabase/schema.sql:34` `deck_assignments`
- Mai più copie di quelle possedute, mai copie di un altro utente: `supabase/schema.sql:48` `chk_assign`
- Allineamento, solo per mazzi fisici non archiviati: `supabase/schema.sql:170` `app.sync_deck`
- Togliere copie impegnate chiede conferma, errore `PT409`: `supabase/schema.sql:354` `app.set_qty`

## Collegato a

- **appartiene a:** [mazzo](mazzo.md) e [copia](../carte/copia.md)
- **somiglia a, ma non è:** `deck_cards`, la lista desiderata

## Se lo cambi

- **Colpisce:** ogni funzione che chiama `app.sync_deck`: modifica del mazzo, importazione, acquisto di un desiderio, spostamento tra mazzi (`deck_move_card`), aggiunta dalla collezione, scambi (`app.move_copies`). Colpisce anche i conti di copie libere e mancanti in tutta l'app.
- **Non colpisce:** i prestiti: una carta prestata non si sposta e resta riservata dov'era.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Collection | mostra libere e nei mazzi |
| Missing e Swaps | calcolano che cosa manca |
| Amici | vedono quante copie sono libere |

## Fonte

- [schema.sql](../../../supabase/schema.sql)
