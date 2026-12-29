---
type: object
description: il sito e il server precedenti, superati ma ancora usati dalle prove
cluster: app
universe: leftover
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
entity: frontend/services/routes.ts
---

# Vecchio sito

`frontend/`, il sito prima di Omiku, e `backend/`, il server ancora precedente. Omiku non importa nulla da nessuno dei due.

## Perché è ancora qui

Le prove della cartella `tests/` girano su `frontend/`, e usano il PostgreSQL che arriva con le dipendenze di `backend/`. In `backend/.data` c'è il vecchio database locale, che non è nel repository.

## Forma

- Operazioni del sito: `frontend/services/routes.ts`
- Prove che lo importano: `tests/routes.ts:14` `frontend/services/api.js`, `tests/mock-supabase.ts:10` `frontend/services/supabase.js`, `tests/anteprima.ts:15` `frontend/services/routes.js`, `tests/scanner-recognize.ts:3` `frontend/features/scanner`
- PostgreSQL per le prove: `backend/package.json:13` `embedded-postgres`

Funzioni del database usate solo qui: `collection_bulk_delete`, `collection_set_printings`, `deck_archive`, `deck_bulk_remove`, `deck_collect`, `deck_convert`, `deck_editions`, `my_oracles`, `stats`, `wishlist_list`, `wishlist_set_printing`, `wishlist_set_prices`.

## Collegato a

- **condivide con Omiku:** lo stesso [database](database.md)
- **descritto da:** `docs/api.md`, `docs/scanner.md`, parte di `docs/sicurezza.md` e `docs/telefono.md`

## Se lo cambi

- **Colpisce:** se lo elimini si fermano `npm run dev`, `build`, `typecheck`, `test`, `test:web`, `test:scanner` e `anteprima` della cartella principale.
- **Non colpisce:** Omiku, che ha i suoi comandi in `app/`.

## Dove si vede

| Dove | Che cosa fa |
|---|---|
| `npm run dev` dalla cartella principale | avvia questo sito, non Omiku |
| `firebase.json` nell'ultimo commit | pubblica ancora `frontend/dist`; il passaggio ad `app/dist` è una modifica locale: vedi [pubblicare](../../processi/pubblicare.md) |

## Fonte

- [routes.ts](../../../frontend/services/routes.ts), [package.json](../../../package.json)
