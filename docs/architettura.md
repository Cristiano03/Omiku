# Architettura

Nessun server: l'app Omiku (React, su Firebase Hosting) parla direttamente con **Supabase** (Postgres + Auth) e con **Scryfall**. Le singole parti sono descritte nella mappa: `map/AGENTS.md`.

## Livelli e dipendenze
- **Database (`supabase/`):** `schema.sql` più gli script `aggiorna-omiku-*.sql`. Tabelle, regole di sicurezza (RLS), trigger di integrità e le funzioni chiamate dall'app (`supabase.rpc`). Le funzioni interne stanno nello schema `app`, che l'app non può chiamare direttamente.
- **App (`app/src`):** `app (rotte) → features → services / components`.
  - `services/omiku/`: le operazioni su Supabase; ogni risposta letta è controllata con zod. `client.ts` contiene il client e la traduzione degli errori.
  - `services/scryfall/`: ricerca, stampe e riconoscimento dei nomi, direttamente dal browser.
  - `features/*/data.ts`: letture con TanStack Query e riletture dopo una modifica.
  - `data/db.ts`: ultima copia di collezione, desideri e mazzi, per leggerli offline. Offline non si salva.

## Regole che non vanno rotte
1. **Copie reali** (`collection_items`), **composizione desiderata** (`deck_cards`) e **copie riservate** (`deck_assignments`) sono tre cose distinte.
2. L'impossibilità di assegnare più copie di quelle possedute è garantita dai trigger di `schema.sql`, non solo dal codice.
3. Un'operazione che tocca più tabelle dovrebbe essere **una** funzione del database: una chiamata = una transazione, tutto o niente. Oggi fanno eccezione, con più chiamate: spostare o sostituire una carta tra mazzi, aggiungere a un mazzo dalla scansione, importare desideri, salvare una partita.
4. Nell'app c'è solo la chiave pubblica di Supabase. La sicurezza vera sono le regole RLS: ogni riga di collezione, mazzi e desideri ha un `user_id` e ognuno vede e modifica solo le proprie. Ciò che vedono amici e altri giocatori passa solo da funzioni che controllano amicizia, privacy e visibilità.
5. Il catalogo (`cards`, `printings`) è condiviso: tutti lo leggono, ma lo scrive solo il database scaricando i dati da Scryfall (`catalog_fetch`, `catalog_refresh`, estensione `http`): l'app passa solo identificativi. Limiti per account e freno alle richieste: vedi `docs/sicurezza.md`.
6. Errori delle funzioni: i codici `PTnnn` di `schema.sql` diventano lo stato HTTP `nnn`; gli script di Omiku usano codici Postgres (`42501`, `P0002`). `client.ts` li traduce in messaggi.

## Cartelle storiche
- `frontend/` è il sito precedente. Omiku non lo usa; restano legate a lui le prove in `tests/`. Lo descrivono ancora `docs/api.md` e `docs/scanner.md`.
- `backend/` è il vecchio server per il Mac (Express + PostgreSQL incorporato). Resta perché contiene il database locale (`backend/.data`) e perché le prove usano il suo PostgreSQL incorporato.
