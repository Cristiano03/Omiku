---
type: object
description: mazzi degli amici con messaggi, mi piace e commenti
cluster: giocatori
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: app/src/services/omiku/social.ts
---

# Feed, mi piace e commenti

`deck_posts`, `deck_likes` e `deck_comments`: tutto è appeso a un mazzo.

## Perché è fatto così

Non esistono post liberi: il feed è l'elenco dei mazzi visibili, ordinato per ultima modifica o ultimo messaggio. Chi può vedere il mazzo può vedere, apprezzare e commentare, con un'unica regola.

## Forma

- La regola: `supabase/aggiorna-omiku-feed.sql:5` `app.can_see_deck`
- Tabelle: `supabase/aggiorna-omiku-feed.sql:18` `deck_posts`, `supabase/aggiorna-omiku-feed.sql:37` `deck_likes`, `supabase/aggiorna-omiku-feed.sql:54` `deck_comments`
- Elenco, 30 per volta: `supabase/aggiorna-omiku-feed.sql:74` `feed`
- Forma nell'app: `app/src/services/omiku/social.ts:13` `FeedItem`

## Collegato a

- **appartiene a:** [mazzo](../mazzi/mazzo.md); se il mazzo viene eliminato, spariscono anche questi
- **dipende da:** [amicizia](amicizia.md)

## Se lo cambi

- **Colpisce:** `FeedItem` ricostruisce un `DeckSummary`: un campo nuovo lì va aggiunto anche qui.
- **Colpisce anche** l'ordine: `updateDeck` cambia `updated_at`, quindi ogni ritocco alle impostazioni di un mazzo, anche solo fissarlo in alto, lo riporta in cima al feed degli amici.
- **Non colpisce:** i mazzi pubblicati di chi non è tuo amico: si aprono dal profilo, ma non entrano nel feed.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| Friends | mostra il feed |
| Pagina del mazzo | mi piace, commenti, condivisione |

## Fonte

- [social.ts](../../../app/src/services/omiku/social.ts), [aggiorna-omiku-feed.sql](../../../supabase/aggiorna-omiku-feed.sql)
