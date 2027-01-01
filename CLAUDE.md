# Istruzioni per Claude

## Lingua
Rispondi sempre in italiano.

## Dove andare
- L'app è **Omiku**, in `app/`; il database è in `supabase/`. `backend/`, solo sul Mac e fuori da Git, contiene il vecchio database locale con i suoi backup: non cancellarlo.
- Prima di cambiare dati, regole o funzioni del database: `map/impatti/CONTEXT.md` dice quali schede aprire. Per tutto il resto della mappa: `map/AGENTS.md`.
- Se una modifica rende falsa una scheda, correggi la scheda nello stesso lavoro.
- Avvio: `npm run dev --prefix app` (porta 5175). Controllo: `npm run check --prefix app`.

## Rami e pubblicazione
- Si lavora sul ramo `beta` (versione da far provare prima del lancio) e sul canale di anteprima `beta` di Firebase (`npm run firebase -- hosting:channel:deploy beta --only omiku --expires 30d`).
- Il sito principale (https://omiku.web.app) è acceso ma non elencato: chi ha il link entra, i motori di ricerca no (`X-Robots-Tag: noindex` in `firebase.json`, da togliere al lancio). Si pubblica con `npm run firebase -- deploy --only hosting:omiku`. Il vecchio indirizzo (`mtg-commander-archive.web.app`, destinazione `vecchio`) rimanda a quello nuovo.
- `main` è la versione di lancio: lui e il sito pubblico si aggiornano solo quando l'utente dice di pubblicare.

## Roadmap su Notion (da tenere aggiornata da solo)
Pagina condivisa con il socio grafico: "Omiku" (sezioni "🧭 Roadmap" e "📝 Appunti")
https://app.notion.com/p/415ac02fed6b80e49f73e348da6c7ea1

- Non cancellare né riscrivere quello che c'è già nella pagina (PDF del blueprint, idee per lo slogan e ciò che scrivono i soci): fai solo modifiche mirate o aggiunte.

- Quando finisci un lavoro che corrisponde a una casella della roadmap, spuntala su Notion senza che te lo chiedano, e dillo nella risposta.
- Nella sezione "📝 Appunti" in fondo alla pagina annota, senza che te lo chiedano:
  - **🐞 Problemi da risolvere**: problemi trovati e non ancora risolti, come caselle da spuntare;
  - **💡 Possibili soluzioni e idee**: soluzioni possibili a un problema, idee emerse lavorando;
  - **✔️ Decisioni prese**: scelte fatte con l'utente.
  Quando un problema è risolto, spunta la sua casella e aggiungi in breve come.
- La pagina la legge anche il socio grafico: scrivi frasi brevi e semplici, senza dettagli tecnici (niente nomi di file, librerie o servizi interni). I dettagli tecnici restano nel codice e nei commit.
- Simboli dei responsabili: 🎨 grafica, 💻 sviluppo, 🤝 insieme.
