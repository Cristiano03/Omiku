---
type: process
description: l'app compilata arriva sul canale di prova o sul sito pubblico
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/app/database.md]
produces: []
---

# Pubblicare

L'app compilata arriva sul canale di prova `beta` o, al lancio, sul sito pubblico.

## Entra, succede, esce

Cartella di lavoro → `app/dist` → Firebase Hosting.

## Perché è fatto così

Fino al lancio si prova solo dal canale. Le regole su rami, canale e sito pubblico sono in [CLAUDE.md](../../CLAUDE.md): qui non si ripetono.

## Passi

1. `npm run check --prefix app`: tipi, stile e prove di Omiku
2. Eventuali script del [database](cambiare-il-database.md)
3. Il comando del canale `beta` scritto in [CLAUDE.md](../../CLAUDE.md); Firebase compila `app/` da solo, grazie a `firebase.json:10` `predeploy`

Firebase pubblica i file che ci sono nella cartella, non l'ultimo commit. Il passaggio da `frontend/dist` ad `app/dist` (`firebase.json:4` `public`) è ancora una modifica locale: da una copia pulita del ramo si pubblicherebbe il vecchio sito.

## Se lo cambi

- **Colpisce:** `npm run deploy` aggiorna il sito pubblico **e** la destinazione `vecchio`, il rinvio dal vecchio indirizzo. La Content-Security-Policy in `firebase.json` blocca ogni indirizzo esterno non elencato, ma solo online: in locale tutto sembra funzionare.
- **Non colpisce:** il database, che si aggiorna a parte.

## Fonte

- [firebase.json](../../firebase.json), [package.json](../../package.json), [firebase-supabase.md](../../docs/firebase-supabase.md)
