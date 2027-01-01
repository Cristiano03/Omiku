# Come si legge la mappa

Un cambiamento si prepara così: [impatti](impatti/CONTEXT.md), poi le schede che indica, poi il codice citato.

## Vivo, superato, solo sulla carta

| Stato | Che cosa | Come trattarlo |
|---|---|---|
| `live` | `app/`, `supabase/` | si lavora qui |
| `leftover` | le funzioni del database che usava solo il vecchio sito, elencate in [database](oggetti/app/database.md) | si tocca solo se il lavoro riguarda proprio quello |
| `ghost` | la pagina `/waitlist` (segnaposto in `app/src/app/routes.tsx`), le combo nella stima del bracket, gli avvisi di prezzo | non esistono nel codice: non costruirci sopra |

I commenti del codice citano `HANDOFF`, `ARCHITECTURE`, `DATA-SOURCES` e `TONE-OF-VOICE`: sono documenti di consegna che non stanno in questo repository.

## Nomi che ingannano

| Nome | Vuol dire |
|---|---|
| Omiku | l'app in `app/`; il sito è `omiku.web.app`; la cartella del progetto si chiama ancora `mtg-commander-manager` |
| copia | `CopyGroup` nell'app, una riga di `collection_items` nel database: un gruppo di copie identiche, non una sola |
| carta / stampa | `oracle_id` (tabella `cards`) / `printing_id` (tabella `printings`) |
| `id` di una `Card` di Scryfall | è la stampa, non la carta; la carta è `oracleId` |
| riservata | `deck_assignments` nel database, `inDeck` e `inDecks` nell'app |
| `missing` | per un tuo mazzo: copie non riservate; per il mazzo di un altro: copie che non possiedi |
| friends / `friendships` | la tabella contiene anche le richieste in attesa |
| `exchange` | scambio, regalo e prestito insieme; `trade` è solo lo scambio |
| `app` | cartella dell'app, ma anche schema interno del database (`app.sync_deck`) |

## Eccezione voluta

`CLAUDE.md` nella radice contiene regole di lavoro, non solo un rinvio: Claude lo carica sempre, e quelle regole devono valere anche per chi non apre la mappa. La mappa non le ripete.

## Citazioni

`percorso:riga` più il nome del simbolo, dalla radice del repository. Se la riga si è spostata, cerca il simbolo. Ogni scheda dice in `verified:` quando e su quale commit è stata controllata.

## Che cosa punta qui da fuori

Queste cose dipendono dal repository senza comparire nel codice. L'elenco contiene solo ciò che si vede da dentro: va completato da chi gestisce il progetto.

- Progetto Supabase: riceve a mano gli script di `supabase/`; vedi [cambiare il database](processi/cambiare-il-database.md).
- Firebase Hosting, destinazioni `archive` e `vecchio` in `.firebaserc`.
- `.claude/launch.json`: avvia `omiku` (porta 5175).
- `backend/` sul Mac, fuori da Git: il vecchio database locale e i suoi backup.
- QR stampati o salvati dai giocatori: puntano a `/join/<id>`.
