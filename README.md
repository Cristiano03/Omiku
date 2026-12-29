# Omiku (MTG Commander Archive)

App per giocatori di Commander: collezione, mazzi, scansione delle carte, amici, scambi e tavolo di gioco. L'app si chiama **Omiku**; repository e indirizzo del sito usano ancora il nome precedente.

Nessun server: l'app sta su **Firebase Hosting** e parla direttamente con **Supabase** (database e account) e con **Scryfall** (carte e prezzi).

## Struttura
```
app/        Omiku: React + TypeScript + Vite. È l'app su cui si lavora
  src/app/         rotte e impaginazione
  src/features/    una cartella per funzione (collection, decks, friends, play, scan, import…)
  src/services/    omiku/ (Supabase), scryfall/, errori
  src/data/        copie per la lettura offline
  src/components/  parti riusabili
  src/design/      colori, misure e animazioni
supabase/   schema.sql più gli script aggiorna-*.sql, da eseguire a mano nel SQL Editor
map/        mappa del codice: che cosa sono le cose e che cosa si muove se ne cambi una
docs/       architettura, pubblicazione, sicurezza; alcuni documenti parlano ancora del vecchio sito
tests/      prove dello schema e del vecchio sito su un PostgreSQL temporaneo
frontend/   vecchio sito: superato, ma le prove in tests/ lo usano ancora
backend/    vecchio server per il Mac: contiene il database locale
firebase/   rinvio dal vecchio indirizzo
```

## Comandi di Omiku
```
npm install --prefix app
npm run dev --prefix app      # http://127.0.0.1:5175 (serve app/.env, vedi docs/firebase-supabase.md)
npm run check --prefix app    # tipi, stile e prove
```

## Comandi della cartella principale
Riguardano il database e il vecchio sito. Prima serve `npm install`.
```
npm test               # prove di supabase/schema.sql (non comprende gli script aggiorna-omiku-*)
npm run test:web       # operazioni del vecchio sito (serve la rete)
npm run test:scanner   # scanner del vecchio sito
npm run dev            # il vecchio sito, non Omiku
npm run anteprima      # il vecchio sito con dati di esempio: http://127.0.0.1:5174
```

## Dove continuare
- Cambiare qualcosa: `map/impatti/CONTEXT.md`
- Come è fatta: `docs/architettura.md`
- Pubblicare e canale di prova: `map/processi/pubblicare.md`
- Database: `map/processi/cambiare-il-database.md`
