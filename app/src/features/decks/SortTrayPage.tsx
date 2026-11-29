import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useState, type CSSProperties } from "react";
import { useNavigate } from "react-router";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { PriceSource } from "../../components/ui/PriceSource";
import { Spinner } from "../../components/ui/Spinner";
import { duration, ease } from "../../design/motion";
import { formatPrice } from "../../lib/formatPrice";
import { addFromCollection, changeCard, imageSize, type DeckSummary } from "../../services/omiku/decks";
import { splitName } from "../../services/scryfall";
import { useAccount } from "../auth/account";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { ArtistCredits } from "./ArtistCredits";
import { refreshDecks, useDecks, useOwnedCards } from "./data";
import { colorNames } from "./deckStats";
import { DeckBox } from "./DeckBox";
import { cardsToSort, decksFor, keepAvailable, useKept } from "./sortStore";
import styles from "./SortTray.module.css";

const KEEP_DRAG = -120; // dragging the card this far up keeps it available
const FINISH = { nonfoil: "Normal", foil: "Foil", etched: "Etched" } as const;

/** Best home first: the fewest colours beyond the card's, unfinished before complete. */
const rank = (decks: DeckSummary[]) =>
  [...decks].sort((a, b) => a.colors.length - b.colors.length || Number(a.cards >= 100) - Number(b.cards >= 100) || b.updatedAt.localeCompare(a.updatedAt));

/** Sort tray (/decks/sort): new cards one by one; drag (or tap) a deck to put the card in, drag up to keep it available. */
export function SortTrayPage() {
  const navigate = useNavigate();
  const account = useAccount();
  const uid = account.status === "account" ? account.session.user.id : null;
  const collection = useCollection();
  const decks = useDecks();
  const owned = useOwnedCards();
  const keptIds = useKept(uid);
  const [total, setTotal] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => navigate(-1);

  if (!collection.data || !decks.data)
    return (
      <main className={styles.tray}>
        <div className={styles.loading} role="status" aria-label="Loading">
          <Spinner />
        </div>
      </main>
    );

  const queue = cardsToSort(collection.data, decks.data, keptIds);
  if (queue.length > total) setTotal(queue.length); // "3 of 12" counts from the size the tray opened with
  const card = queue[0];
  if (!card)
    return (
      <main className={styles.tray}>
        <header className={styles.top}>
          <IconButton icon="close" label="Close" onPress={close} />
        </header>
        <EmptyState icon="check" title="All sorted" text="New cards you add show up here, ready to go into a deck." primary={{ label: "Back to decks", onPress: () => navigate("/decks", { replace: true }) }} />
      </main>
    );

  const homes = rank(decksFor(card, decks.data));
  const name = splitName({ name: card.name, setName: "" });
  const oracleId = owned.data?.find((o) => o.itemId === card.id)?.oracleId;
  const into = async (deck: DeckSummary) => {
    if (busy) return;
    setBusy(true);
    const ok = await save(() => addFromCollection(deck.id, [card.id]));
    if (ok) await refreshDecks();
    setBusy(false);
    setHover(null);
    if (!ok) return;
    toast({
      label: `${card.name} is in ${deck.name}`,
      icon: "deck-box",
      // Undo takes one copy of that card back out of the deck.
      action: oracleId ? { label: "Undo", onPress: () => void save(() => changeCard(deck.id, { oracleId }, -1)).then(refreshDecks) } : undefined,
    });
  };
  const keep = () => {
    if (!uid) return;
    keepAvailable(uid, card.id);
    toast({ label: "Kept in your collection", icon: "check", action: { label: "Undo", onPress: () => keepAvailable(uid, card.id, true) } });
  };
  const deckAt = (e: MouseEvent | TouchEvent | PointerEvent) => {
    const p = "touches" in e ? e.touches[0] ?? e.changedTouches[0] : e;
    const el = document.elementsFromPoint(p.clientX, p.clientY).find((x) => x instanceof HTMLElement && x.dataset.deck);
    return el instanceof HTMLElement ? Number(el.dataset.deck) : null;
  };
  const onDrag = (e: MouseEvent | TouchEvent | PointerEvent) => setHover(deckAt(e));
  const onDragEnd = (e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const target = deckAt(e);
    const deck = homes.find((d) => d.id === target);
    if (deck) void into(deck);
    else if (info.offset.y < KEEP_DRAG) keep();
    setHover(null);
  };
  const hovered = homes.find((d) => d.id === hover);

  return (
    <main className={styles.tray} style={{ "--glow": `var(--mana-${({ W: "white", U: "blue", B: "black", R: "red", G: "green", C: "colorless" } as const)[card.colors[0] ?? "C"]})` } as CSSProperties}>
      <div className={styles.glow} aria-hidden="true" />
      <header className={styles.top}>
        <IconButton icon="close" label="Close" onPress={close} />
        <div className={styles.title}>
          <h1 className="t-title-m">To sort</h1>
          <span className={`${styles.muted} t-body-s`}>
            {Math.max(total, queue.length) - queue.length + 1} of {Math.max(total, queue.length)}
          </span>
        </div>
        <span className={styles.spacer} />
      </header>

      <button type="button" className={`${styles.hint} t-caption`} onClick={keep}>
        <Icon name="chevron-down" className={styles.up} /> Up: keep it available
      </button>

      <AnimatePresence mode="popLayout">
        <motion.div
          key={card.id}
          className={styles.stage}
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: duration.swipe, ease: ease.enter } }}
          exit={{ opacity: 0, scale: 0.9, transition: { duration: duration.fast, ease: ease.standard } }}
        >
          <motion.img
            className={styles.card}
            src={imageSize(card.image, "normal") ?? undefined}
            alt={card.name}
            drag
            dragSnapToOrigin
            dragElastic={0.6}
            whileDrag={{ scale: 0.55, rotate: -4 }}
            onDrag={onDrag}
            onDragEnd={onDragEnd}
            draggable={false}
          />
          <div className={styles.name}>
            <span className="t-title-l">{name.title}</span>
            {name.subtitle && <span className={`${styles.muted} t-title-s`}>{name.subtitle}</span>}
          </div>
          <div className={styles.badges}>
            {(card.colors.length ? card.colors : (["C"] as const)).map((c) => (
              <ColorBadge key={c} color={c} />
            ))}
          </div>
          <p className={`${styles.price} t-body-s`}>
            <span className="t-title-s">{formatPrice(card.priceEur)}</span>
            <span className={styles.muted}>
              {card.typeLine.split(" — ")[1]?.split(" ")[0] ?? card.typeLine.split(" — ")[0]} · {card.set.toUpperCase()} · {FINISH[card.finish]} {card.condition}
            </span>
            <PriceSource />
          </p>
        </motion.div>
      </AnimatePresence>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          {hovered ? (
            <span className={`${styles.drop} t-body-s`}>
              <Icon name="plus" className={styles.dropIcon} /> {hovered.name} · {hovered.cards + 1}/100
            </span>
          ) : (
            <h2 className="t-subtitle-m">Drag it into a deck</h2>
          )}
          <span className={`${styles.muted} t-body-s`}>{card.colors.length ? `${colorNames(card.colors)} decks only` : "Any deck"}</span>
        </div>
        <div className={styles.shelf}>
          {homes.map((d, i) => (
            <div key={d.id} className={styles.home}>
              <button
                type="button"
                data-deck={d.id}
                className={`${styles.box} ${hover === d.id ? styles.hovered : ""}`}
                aria-label={`Put ${card.name} in ${d.name}`}
                disabled={busy}
                onClick={() => void into(d)}
              >
                <DeckBox deck={d} />
              </button>
              {i === 0 && <Badge label="Suggested" />}
            </div>
          ))}
          <button type="button" className={`${styles.newDeck} t-body-s`} onClick={() => navigate("/decks/new")}>
            <Icon name="plus" className={styles.dropIcon} />
            New
          </button>
        </div>
        <ArtistCredits printingIds={homes.map((d) => d.artPrintingId)} />
      </section>
    </main>
  );
}
