# Regole delle schede

Due soli tipi. Una scheda nuova è una copia del modello in `_templates/`.

| Tipo | Modello | Dove |
|---|---|---|
| `object` | `_templates/object.md` | `oggetti/<gruppo>/` |
| `process` | `_templates/process.md` | `processi/` |

## Campi

- `description`: una riga, finisce nell'indice.
- `universe`: `live`, `leftover` o `ghost`; che cosa vogliono dire è in [CONTEXT.md](../CONTEXT.md).
- `status`: `verified` solo con data, commit e citazioni; `stale` se il codice è cambiato; `stub` se è vuota.
- `consumes`, `produces`: solo nei processi, link alle schede degli oggetti.

## Regole

- Una scheda dice perché una cosa è fatta così e che cosa colpisce. Non ricopia il codice.
- **Colpisce** elenca solo il primo passo. **Non colpisce** nomina il vicino che verrebbe da controllare per errore.
- Un fatto sta in una scheda sola; le altre la collegano.

## Dopo ogni modifica

Dalla radice del repository:

```
python3 -I map/_tools/index.py oggetti/carte oggetti/mazzi oggetti/giocatori oggetti/app processi
python3 -I map/_tools/links.py
```

Gli `_index.md` sono generati: non si scrivono a mano.
