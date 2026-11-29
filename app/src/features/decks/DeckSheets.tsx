// ⧉ Add to deck (card page) and ⧉ Card in deck (deck page, Edit deck). One at a time; any screen can open them.
import { useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { toast } from "../../components/feedback/Toast";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { FieldRow } from "../../components/ui/FieldRow";
import { Spinner } from "../../components/ui/Spinner";
import { changeCard, moveCard, type Deck, type DeckCard, type DeckSummary } from "../../services/omiku/decks";
import type { Card } from "../../services/scryfall";
import { requireAccount } from "../auth/AccountNeeded";
import { OracleLine } from "../cards/OracleText";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { ArtistCredits } from "./ArtistCredits";
import { refreshDecks, useDecks, useDecksWithCard } from "./data";
import { DeckRow } from "./Rows";
import styles from "./DeckSheets.module.css";

type Open = { kind: "add"; card: Card } | { kind: "inDeck"; deck: Deck; row: DeckCard } | null;
let state: Open = null;
const listeners = new Set<() => void>();
const setOpen = (next: Open) => ((state = next), listeners.forEach((l) => l()));
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

export const addToDeck = (card: Card) => requireAccount(() => setOpen({ kind: "add", card }));
export const openCardInDeck = (deck: Deck, row: DeckCard) => setOpen({ kind: "inDeck", deck, row });

const FINISH = { nonfoil: "Normal", foil: "Foil", etched: "Etched" } as const;
const LANG: Record<string, string> = { en: "English", it: "Italian", ja: "Japanese", de: "German", fr: "French", es: "Spanish", pt: "Portuguese" };
/** "Your Foil · EX copy" bits for a collection row. */
const copyText = (g: { finish: keyof typeof FINISH; condition: string; lang: string }) => `${FINISH[g.finish]} · ${g.condition} · ${LANG[g.lang] ?? g.lang.toUpperCase()}`;

export function DeckSheets() {
  const current = useSyncExternalStore(subscribe, () => state);
  // The last sheet stays mounted while it animates out.
  const [last, setLast] = useState(current);
  if (current && current !== last) setLast(current);
  const close = () => setOpen(null);
  return (
    <>
      {last?.kind === "add" && <AddToDeckSheet open={current === last} card={last.card} onClose={close} />}
      {last?.kind === "inDeck" && <CardInDeckSheet open={current === last} at={last} onClose={close} />}
    </>
  );
}

const fits = (deck: DeckSummary, card: Card) => card.colors.every((c) => deck.colors.includes(c));

function AddToDeckSheet({ open, card, onClose }: { open: boolean; card: Card; onClose: () => void }) {
  const navigate = useNavigate();
  const decks = useDecks();
  const collection = useCollection();
  const withCard = useDecksWithCard(card.oracleId);
  const [busy, setBusy] = useState(false);

  const mine = (collection.data ?? []).filter((g) => g.name === card.name);
  const free = mine.find((g) => g.free > 0);
  const all = (decks.data ?? []).filter((d) => !d.archived);
  const already = all.filter((d) => withCard.data?.some((w) => w.id === d.id));
  const list = all.filter((d) => fits(d, card) && !already.includes(d));
  const others = all.length - list.length - already.length;

  const add = async (deck: DeckSummary) => {
    if (busy) return;
    setBusy(true);
    const ok = await save(() => changeCard(deck.id, card, 1));
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    onClose();
    toast({ label: `Added to ${deck.name}`, icon: "deck-box", action: { label: "Open", onPress: () => navigate(`/deck/${deck.id}`) } });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      closeButton
      title="Add to a deck"
      subtitle={free ? `Uses your ${copyText(free)} copy (available)` : mine.length ? "Your copies are all in decks" : "Not in your collection yet"}
      media={card.image && <img className={styles.thumb} src={card.image.small} alt="" />}
    >
      <div className={styles.body}>
        {decks.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading decks">
            <Spinner />
          </div>
        ) : (
          <>
            {list.length > 0 && (
              <section className={styles.section}>
                <h3 className="t-subtitle-m">Fits the colors</h3>
                {list.map((d) => (
                  <DeckRow key={d.id} deck={d} subtitle={`${d.cards}/100`} onPress={() => void add(d)} />
                ))}
              </section>
            )}
            {already.length > 0 && (
              <section className={styles.section}>
                <h3 className="t-subtitle-m">Already in</h3>
                {already.map((d) => (
                  <DeckRow key={d.id} deck={d} subtitle={`${d.cards}/100`} onPress={() => (onClose(), navigate(`/deck/${d.id}`))} />
                ))}
              </section>
            )}
            {others > 0 && (
              <p className={`${styles.muted} t-body-s`}>
                {others} other {others === 1 ? "deck doesn't" : "decks don't"} match {card.colors.length ? "its colors" : "it"}
              </p>
            )}
            <Button
              variant="secondary"
              icon="plus"
              onPress={() => {
                onClose();
                navigate(card.canBeCommander ? `/decks/new?commander=${card.id}` : "/decks/new");
              }}
            >
              New deck with this card
            </Button>
            <ArtistCredits printingIds={[...list, ...already].map((d) => d.artPrintingId)} />
          </>
        )}
      </div>
    </Sheet>
  );
}

function CardInDeckSheet({ open, at, onClose }: { open: boolean; at: { deck: Deck; row: DeckCard }; onClose: () => void }) {
  const navigate = useNavigate();
  const collection = useCollection();
  const decks = useDecks();
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const { deck, row } = at;

  const mine = (collection.data ?? []).filter((g) => g.name === row.name);
  const used = mine.find((g) => g.inDecks > 0) ?? mine[0];
  const copy = row.inDeck > 0 && used ? copyText(used) : mine.length ? "Owned, not in this deck" : "Not in your collection";
  const close = () => (setMoving(false), onClose());

  const remove = async () => {
    setBusy(true);
    const ok = await save(() => changeCard(deck.id, row, -row.qty, row.commander));
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    close();
    toast({
      label: `${row.name} removed`,
      icon: "trash",
      action: { label: "Undo", onPress: () => void save(() => changeCard(deck.id, row, row.qty, row.commander)).then(refreshDecks) },
    });
  };
  const move = async (to: DeckSummary) => {
    setBusy(true);
    const ok = await save(() => moveCard(deck.id, to.id, row));
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    close();
    toast({ label: `Moved to ${to.name}`, icon: "deck-box", action: { label: "Open", onPress: () => navigate(`/deck/${to.id}`) } });
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      closeButton
      title={moving ? "Move to…" : row.name}
      subtitle={moving ? row.name : row.typeLine}
      media={row.image && <img className={styles.thumb} src={row.image} alt="" />}
    >
      {moving ? (
        <div className={styles.body}>
          {(decks.data ?? [])
            .filter((d) => d.id !== deck.id && !d.archived)
            .map((d) => (
              <DeckRow key={d.id} deck={d} subtitle={`${d.cards}/100`} onPress={busy ? undefined : () => void move(d)} />
            ))}
          {!decks.data?.some((d) => d.id !== deck.id) && <p className={`${styles.muted} t-body-s`}>You have no other decks.</p>}
          <Button variant="secondary" onPress={() => setMoving(false)}>
            Back
          </Button>
        </div>
      ) : (
        <div className={styles.body}>
          {row.oracleText && (
            <div className={`${styles.oracle} t-body-m`}>
              {row.oracleText.split("\n").map((line, i) => (line ? <OracleLine key={i} text={line} /> : <hr key={i} className={styles.faceBreak} />))}
            </div>
          )}
          <div className={styles.group}>
            <FieldRow label="Your copy" value={copy} onPress={() => (close(), navigate(row.printingId ? `/card/${row.printingId}` : "/collection"))} />
            <FieldRow label="Full card details" value="Printings, rules" onPress={() => (close(), row.printingId && navigate(`/card/${row.printingId}`))} />
          </div>
          <div className={styles.footer}>
            <Button variant="danger" icon="trash" state={busy ? "loading" : "default"} onPress={remove}>
              Remove
            </Button>
            <Button variant="secondary" icon="swap" onPress={() => setMoving(true)}>
              Move to…
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
