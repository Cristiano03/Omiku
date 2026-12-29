---
type: process
description: uno scambio, un regalo o un prestito dalla proposta alla fine
universe: live
status: verified
verified: 2026-12-29, 91dd867 più modifiche locali
consumes: [../oggetti/giocatori/amicizia.md, ../oggetti/carte/copia.md]
produces: [../oggetti/giocatori/scambio.md, ../oggetti/carte/copia.md, ../oggetti/carte/desiderio.md, ../oggetti/mazzi/copia-riservata.md]
---

# Scambiare, regalare, prestare

Una proposta tra amici arriva alla fine e, se serve, sposta le copie.

## Entra, succede, esce

Copie scelte da una o due collezioni → accordo → copie nella collezione dell'altro, tranne nei prestiti.

## Perché è fatto così

Nello scambio l'accordo e il passaggio delle carte sono due momenti: ci si accorda a distanza e ci si scambia al tavolo. Le collezioni cambiano solo quando entrambi confermano.

| | Accettato | Le copie si spostano |
|---|---|---|
| Scambio | `agreed` | quando entrambi toccano "swapped" |
| Regalo | `done` | subito |
| Prestito | `agreed` | mai; finisce con `returned` |

## Passi

1. Creazione, solo tra amici: `supabase/aggiorna-omiku-scambi.sql:101` `exchange_create`
2. Controproposta, che passa il turno: `supabase/aggiorna-omiku-scambi.sql:114` `exchange_change`
3. Accetta, rifiuta, annulla, scambiato, restituito: `supabase/aggiorna-omiku-scambi.sql:131` `exchange_act`
4. Spostamento: `supabase/aggiorna-omiku-scambi.sql:49` `app.move_copies`: se quelle libere non bastano le toglie dai mazzi di chi le dà, poi le aggiunge a chi le riceve, riallinea i mazzi e abbassa i desideri
5. Rilettura nell'app: `app/src/features/friends/ExchangePages.tsx:35` `refreshExchanges`

Al tavolo "Swap now" (`app/src/features/play/TableSwaps.tsx:18` `TableSwaps`) chiama la stessa funzione ma non rilegge i dati: la riga e la collezione restano vecchie finché la cache non scade. Letto nel codice, non provato.

## Se lo cambi

- **Colpisce:** collezione, mazzi e desideri di **due** persone.
- **Non colpisce:** una copia prestata resta nella collezione e nei mazzi di chi la presta: l'app non impedisce di regalarla o scambiarla nel frattempo.

## Fonte

- [aggiorna-omiku-scambi.sql](../../supabase/aggiorna-omiku-scambi.sql), [ExchangePages.tsx](../../app/src/features/friends/ExchangePages.tsx)
