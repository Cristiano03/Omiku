import { motion, type PanInfo } from "motion/react";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { AppHeader } from "../../components/layout/AppHeader";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { manaVar } from "../../components/mana/ManaSymbol";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { PageDots } from "../../components/ui/PageDots";
import { PriceTag } from "../../components/ui/PriceTag";
import { SectionHeader } from "../../components/ui/Small";
import { Spinner } from "../../components/ui/Spinner";
import { StatTile } from "../../components/ui/StatTile";
import { duration, ease } from "../../design/motion";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { refreshPrices, type CopyGroup } from "../../services/omiku/collection";
import { imageSize } from "../../services/omiku/decks";
import { splitName } from "../../services/scryfall";
import { useFirstCards } from "../add/useFirstCards";
import { useCollection, useWishlist } from "../collection";
import { save } from "../collection/data";
import { ArtistCredits } from "../decks/ArtistCredits";
import { refreshDecks, useDecks } from "../decks/data";
import { colorNames } from "../decks/deckStats";
import { DeckBox } from "../decks/DeckBox";
import { inProgress, useGame } from "../play/store";
import { addedWhen, colorIdentity, featured, pricesDate, recentlyAdded } from "./model";
import styles from "./Home.module.css";

const SWIPE = 60; // px of drag that moves to the next featured card

/** Home for players with an account: value, featured cards, what needs attention, colours, decks, shortcuts, recent cards. */
export function SignedInHome() {
  const navigate = useNavigate();
  const collection = useCollection();
  const decks = useDecks();
  const wishlist = useWishlist();
  const [refreshing, setRefreshing] = useState(false);
  const game = useGame();
  const firstCards = useFirstCards();
  const playing = inProgress(game) && !!game?.startedAt;

  if (collection.isPending)
    return (
      <Screen>
        <div className={styles.loading} role="status" aria-label="Loading">
          <Spinner />
        </div>
      </Screen>
    );
  const header = <AppHeader onProfile={() => navigate("/me")} />;
  if (collection.isError)
    return (
      <Screen>
        <div className={styles.home}>
          {header}
          <EmptyState icon="alert" title="Can't load your collection" text={userMessage(collection.error)} primary={{ label: "Try again", onPress: () => collection.refetch() }} />
        </div>
      </Screen>
    );
  const groups = collection.data;
  if (!groups.length)
    return (
      <Screen>
        <div className={styles.home}>
          {header}
          <EmptyState
            icon="collection"
            title="Bring your collection in"
            {...firstCards}
          />
        </div>
      </Screen>
    );

  const value = groups.reduce((n, g) => n + (g.priceEur ?? 0) * g.qty, 0);
  const [whole, cents] = value.toFixed(2).split(".");
  const date = pricesDate(groups);
  const allDecks = (decks.data ?? []).filter((d) => !d.archived);
  const attention = allDecks.filter((d) => d.missing > 0);
  const wishes = wishlist.data ?? [];
  const wishValue = wishes.reduce((n, w) => n + (w.priceEur ?? 0) * w.qtyWanted, 0);

  const refresh = async () => {
    setRefreshing(true);
    const ok = await save(() => refreshPrices(groups.map((g) => g.printingId)));
    if (ok) await refreshDecks();
    setRefreshing(false);
    if (ok) toast({ label: "Prices updated", icon: "refresh" });
  };

  return (
    <Screen>
      <div className={styles.home}>
        {header}

        <section className={styles.value}>
          <div className={styles.valueText}>
            <span className={`${styles.muted} t-body-s`}>Collection value</span>
            <span className={styles.amount}>
              <span className="t-title-s">€</span>
              <span className="t-display">
                {Number(whole).toLocaleString("en-GB")}.{cents}
              </span>
            </span>
            {date && <span className={`${styles.muted} t-caption`}>Cardmarket prices and banlist · {date}</span>}
          </div>
          <IconButton icon="refresh" label={refreshing ? "Updating prices" : "Update prices"} disabled={refreshing} onPress={() => void refresh()} />
        </section>

        <Featured cards={featured(groups)} />

        {attention.length > 0 && (
          <Link to={attention.length === 1 ? `/deck/${attention[0].id}/missing` : "/decks"} className={`${styles.shortcut} ${styles.attention}`}>
            <span className={styles.dot} aria-hidden="true" />
            <span className={styles.shortcutText}>
              <span className="t-subtitle-m">
                {attention.length} {attention.length === 1 ? "deck needs" : "decks need"} attention
              </span>
              <span className={`${styles.warn} t-body-s`}>
                {attention[0].name} · {attention[0].missing} {attention[0].missing === 1 ? "card" : "cards"} missing
              </span>
            </span>
            <Icon name="chevron" className={styles.chevron} />
          </Link>
        )}

        <ColorIdentity groups={groups} />

        <div className={styles.stats}>
          <StatTile value={groups.reduce((n, g) => n + g.qty, 0)} label="Copies" onPress={() => navigate("/collection")} />
          <StatTile value={groups.reduce((n, g) => n + g.free, 0)} label="Available" onPress={() => navigate("/collection?s=available")} />
          <StatTile value={groups.reduce((n, g) => n + g.inDecks, 0)} label="In decks" onPress={() => navigate("/collection?s=decks")} />
        </div>

        <section className={`${styles.section} ${styles.deckShelf}`}>
          <SectionHeader title="Your decks" linkLabel="See all" onLink={() => navigate("/decks")} />
          <div className={styles.shelf}>
            {allDecks.slice(0, 8).map((d) => (
              <Link key={d.id} to={`/deck/${d.id}`} className={styles.deck}>
                <DeckBox deck={d} />
              </Link>
            ))}
            <Link to="/decks/new" className={`${styles.newDeck} t-body-s`}>
              <Icon name="plus" className={styles.plus} />
              New deck
            </Link>
          </div>
        </section>

        <div className={styles.links}>
          <Link to={playing ? "/play/game" : "/play"} className={styles.shortcut}>
            <span className={styles.icon}>
              <Icon name="dice" />
            </span>
            <span className={styles.shortcutText}>
              <span className="t-subtitle-m">{playing ? "Resume game" : "Start a game"}</span>
              <span className={`${styles.muted} t-body-s`}>{playing ? "Your game is saved where you left it" : "Life counter for up to 4 players"}</span>
            </span>
            <Icon name="chevron" className={styles.chevron} />
          </Link>
          {wishes.length > 0 && (
            <Link to="/collection/wishlist" className={styles.shortcut}>
              <span className={styles.icon}>
                <Icon name="star" />
              </span>
              <span className={styles.shortcutText}>
                <span className="t-subtitle-m">Wishlist</span>
                <span className={`${styles.muted} t-body-s`}>
                  {wishes.length} {wishes.length === 1 ? "card" : "cards"} · about {formatPrice(wishValue)}
                </span>
              </span>
              <Icon name="chevron" className={styles.chevron} />
            </Link>
          )}
        </div>

        <section className={`${styles.section} ${styles.recentBox}`}>
          <SectionHeader title="Recently added" linkLabel="Collection" onLink={() => navigate("/collection")} />
          <div>
            {recentlyAdded(groups).map((g) => (
              <Link key={g.id} to={`/card/${g.printingId}`} className={styles.recent}>
                {g.image ? <img className={styles.thumb} src={g.image} alt="" /> : <span className={styles.thumb} />}
                <span className={styles.shortcutText}>
                  <span className="t-body-m">{g.name}</span>
                  <span className={`${styles.muted} t-caption`}>
                    {g.set.toUpperCase()} · {addedWhen(g.addedAt)}
                  </span>
                </span>
                <span className="t-body-m">{formatPrice(g.priceEur)}</span>
              </Link>
            ))}
          </div>
        </section>

        <ArtistCredits printingIds={allDecks.slice(0, 8).map((d) => d.artPrintingId)} />
      </div>
    </Screen>
  );
}

// The front card and the two that peek out behind it (px from the centre).
const POSE = {
  front: { x: 0, rotate: 0, scale: 1, opacity: 1 },
  left: { x: -57, rotate: -8, scale: 0.7, opacity: 0.6 },
  right: { x: 57, rotate: 8, scale: 0.7, opacity: 0.6 },
};

/** Featured Card: a small fan, the front card whole; swipe sends it behind and the next one comes forward, tap to open. */
function Featured({ cards }: { cards: CopyGroup[] }) {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const dragged = useRef(false);
  if (!cards.length) return null;
  const card = cards[i % cards.length];
  const name = splitName({ name: card.name, setName: "" });
  const next = (step: number) => setI((x) => (x + step + cards.length) % cards.length);
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE) next(1);
    else if (info.offset.x > SWIPE) next(-1);
  };
  return (
    <section className={styles.featured} aria-roledescription="carousel" aria-label="Featured cards">
      <div className={styles.fan}>
        {cards.map((c, j) => {
          const k = (j - (i % cards.length) + cards.length) % cards.length; // 0 front, 1 behind on the right, last behind on the left
          const front = k === 0;
          return (
            <motion.div
              key={c.id}
              className={styles.slot}
              style={{ zIndex: front ? 1 : 0 }}
              inert={!front}
              initial={false}
              animate={front ? POSE.front : k === 1 ? POSE.right : POSE.left}
              transition={{ duration: duration.swipe, ease: ease.enter }}
            >
              <motion.button
                type="button"
                className={styles.front}
                aria-label={`Open ${c.name}`}
                drag="x"
                dragSnapToOrigin
                onPointerDown={() => (dragged.current = false)}
                onDragStart={() => (dragged.current = true)}
                onDragEnd={onDragEnd}
                // Releasing a mouse drag also fires a click: only a real tap (or Enter, detail 0) opens the card.
                onClick={(e) => (dragged.current && e.detail ? undefined : navigate(`/card/${c.printingId}`))}
              >
                <img src={imageSize(c.image, "normal") ?? undefined} alt="" draggable={false} />
              </motion.button>
            </motion.div>
          );
        })}
      </div>
      <div className={styles.featuredName}>
        <span className="t-title-l">{name.title}</span>
        {name.subtitle && <span className={`${styles.muted} t-title-s`}>{name.subtitle}</span>}
      </div>
      <div className={styles.badges}>
        {(card.colors.length ? card.colors : (["C"] as const)).map((c) => (
          <ColorBadge key={c} color={c} />
        ))}
      </div>
      <PriceTag amount={card.priceEur} />
      {cards.length > 1 && <PageDots count={cards.length} active={i % cards.length} />}
      <p className={`${styles.muted} t-caption`}>Featured · swipe to browse, tap to open</p>
    </section>
  );
}

/** Color Identity: tap a colour to see how many of your copies carry it. */
function ColorIdentity({ groups }: { groups: CopyGroup[] }) {
  const counts = colorIdentity(groups);
  const [picked, setPicked] = useState(() => counts.reduce((a, b) => (b.count > a.count ? b : a)).color);
  const shown = counts.find((x) => x.color === picked)!;
  const label = picked === "C" ? "colorless" : colorNames([picked]).toLowerCase();
  return (
    <section className={styles.identity}>
      <div className={styles.identityHead}>
        <h2 className="t-subtitle-m">Color identity</h2>
        <span className={`${styles.muted} t-caption`}>Tap a color</span>
      </div>
      <p className={styles.identityValue}>
        <span className="t-display">{shown.count}</span>
        <span className={`${styles.muted} t-body-s`}>
          {label} {shown.count === 1 ? "card" : "cards"} · {Math.round(shown.share * 100)}%
        </span>
      </p>
      <div className={styles.bars} role="radiogroup" aria-label="Color">
        {counts.map((x) => (
          <button
            key={x.color}
            type="button"
            role="radio"
            aria-checked={x.color === picked}
            aria-label={`${x.color === "C" ? "Colorless" : colorNames([x.color])}: ${x.count}`}
            className={styles.barButton}
            style={{ flexGrow: Math.max(x.share, 0.06) }}
            onClick={() => setPicked(x.color)}
          >
            <span className={styles.bar} style={{ background: `var(--mana-${manaVar[x.color]})` }} />
            <span className={`${styles.muted} t-caption`}>{x.color}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
