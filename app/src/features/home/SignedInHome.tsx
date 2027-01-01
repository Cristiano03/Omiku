import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { AppHeader } from "../../components/layout/AppHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { manaVar, type ManaColor } from "../../components/mana/ManaSymbol";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { PageDots } from "../../components/ui/PageDots";
import { PriceTag } from "../../components/ui/PriceTag";
import { SectionHeader } from "../../components/ui/Small";
import { Spinner } from "../../components/ui/Spinner";
import { StatTile } from "../../components/ui/StatTile";
import { badgeItem, duration, ease, subtitleBlock } from "../../design/motion";
import { isReturning, landBack, takeOff } from "../../lib/flight";
import { Tilt } from "../../lib/Tilt";
import { formatPrice } from "../../lib/formatPrice";
import { useWide } from "../../lib/useWide";
import { userMessage } from "../../services/errors";
import { refreshPrices, type CopyGroup } from "../../services/omiku/collection";
import { imageSize } from "../../services/omiku/decks";
import { splitName } from "../../services/scryfall";
import { Letters } from "../cards/CardSummary";
import { useFirstCards } from "../add/useFirstCards";
import { useCollection, useWishlist } from "../collection";
import { save } from "../collection/data";
import { CardThumb, flyCard, stackOf } from "../cards/cardStack";
import { ArtistCredits } from "../decks/ArtistCredits";
import { refreshDecks, useDecks } from "../decks/data";
import { colorNames } from "../decks/deckStats";
import { DeckLink } from "../decks/DeckBox";
import { inProgress, useGame } from "../play/store";
import { addedWhen, colorIdentity, featured, pricesDate, recentlyAdded } from "./model";
import styles from "./Home.module.css";

const SWIPE = 60; // px of drag that moves to the next featured card

/** Home for players with an account: value, featured cards, what needs attention, colours, decks, shortcuts, recent cards. */
export function SignedInHome() {
  const navigate = useNavigate();
  const rail = useWide();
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
  // Next to the side rail, which already has the logo and the profile, just the title.
  const header = rail ? <PageHeader title="Home" /> : <AppHeader onProfile={() => navigate("/me")} />;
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
              <span className={`${styles.muted} t-subtitle-l`}>€</span>
              <span className="t-display">
                {Number(whole).toLocaleString("en-GB")}.{cents}
              </span>
            </span>
            {date && <span className={`${styles.faint} t-caption`}>Cardmarket prices and banlist · {date}</span>}
          </div>
          <IconButton icon="refresh" label={refreshing ? "Updating prices" : "Update prices"} disabled={refreshing} className={styles.refresh} onPress={() => void refresh()} />
        </section>

        <Featured cards={featured(groups)} />

        {attention.length > 0 && (
          <Link to={attention.length === 1 ? `/deck/${attention[0].id}/missing` : "/decks"} className={`${styles.shortcut} ${styles.attention}`}>
            <span className={styles.icon}>
              <Icon name="alert" />
            </span>
            <span className={styles.shortcutText}>
              <span className="t-body-m">
                {attention.length} {attention.length === 1 ? "deck needs" : "decks need"} attention
              </span>
              <span className={`${styles.warn} t-body-xs`}>
                {attention[0].name} · {attention[0].missing} {attention[0].missing === 1 ? "card" : "cards"} missing
              </span>
            </span>
            <Icon name="chevron" className={styles.chevron} />
          </Link>
        )}

        <div className={styles.overview}>
          <ColorIdentity groups={groups} />
          <div className={styles.stats}>
            <StatTile value={groups.reduce((n, g) => n + g.qty, 0)} label="Copies" onPress={() => navigate("/collection")} />
            <StatTile value={groups.reduce((n, g) => n + g.free, 0)} label="Available" onPress={() => navigate("/collection?s=available")} />
            <StatTile value={groups.reduce((n, g) => n + g.inDecks, 0)} label="In decks" onPress={() => navigate("/collection?s=decks")} />
          </div>
        </div>

        <section className={`${styles.section} ${styles.deckShelf}`}>
          <SectionHeader title="Your decks" linkLabel="See all" onLink={() => navigate("/decks")} />
          <div className={styles.shelf}>
            {allDecks.slice(0, 8).map((d) => (
              <DeckLink key={d.id} deck={d} slot="home" className={styles.deck} />
            ))}
            <Link to="/decks/new" className={`${styles.newDeck} t-body-xs`}>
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
              <span className="t-body-m">{playing ? "Resume game" : "Start a game"}</span>
              <span className={`${styles.muted} t-body-xs`}>{playing ? "Your game is saved where you left it" : "Life counter for up to 4 players"}</span>
            </span>
            <Icon name="chevron" className={styles.chevron} />
          </Link>
          {wishes.length > 0 && (
            <Link to="/collection/wishlist" className={styles.shortcut}>
              <span className={styles.icon}>
                <Icon name="star" />
              </span>
              <span className={styles.shortcutText}>
                <span className="t-body-m">Wishlist</span>
                <span className={`${styles.muted} t-body-xs`}>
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
              <Link key={g.id} to={`/card/${g.printingId}`} state={stackOf(recentlyAdded(groups), g.printingId)} onClick={() => flyCard(g.printingId)} className={styles.recent}>
                <CardThumb id={g.printingId} image={g.image} className={styles.thumb} />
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

// The front card and the two that peek out behind it (px from the centre of the stage).
const POSE = {
  front: { x: 0, y: 2, rotate: 0, scale: 1, opacity: 1 },
  left: { x: -66, y: 21, rotate: -9, scale: 0.825, opacity: 0.55 },
  right: { x: 66, y: 21, rotate: 9, scale: 0.825, opacity: 0.55 },
};
const vivid = (c: ManaColor) => (c === "C" ? "var(--mana-colorless)" : `var(--mana-vivid-${manaVar[c]})`);

/** Featured Card: a small fan over a halo in the card's colours; swipe sends the front card behind, tap opens it. */
function Featured({ cards }: { cards: CopyGroup[] }) {
  const navigate = useNavigate();
  // Back from the card page: the card you were looking at is the one in front.
  const [i, setI] = useState(() => Math.max(0, cards.findIndex((c) => isReturning(`card:${c.printingId}`))));
  const dragged = useRef(false);
  const front = useRef<HTMLButtonElement>(null);
  const card = cards[i % cards.length];
  const key = card && `card:${card.printingId}`;
  useLayoutEffect(() => (key ? landBack(key, front.current!, "home") : undefined), [key]);
  if (!card) return null;
  const name = splitName({ name: card.name, setName: "" });
  const colors = card.colors.length ? card.colors : (["C"] as const);
  const next = (step: number) => setI((x) => (x + step + cards.length) % cards.length);
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE) next(1);
    else if (info.offset.x > SWIPE) next(-1);
  };
  const open = () => {
    takeOff(key, front.current!, { slot: "home" });
    navigate(`/card/${card.printingId}`, { state: stackOf(cards, card.printingId) });
  };
  return (
    <section className={styles.featured} aria-roledescription="carousel" aria-label="Featured cards">
      <div className={styles.fan}>
        <span className={`${styles.glow} ${styles.glowLeft}`} style={{ background: vivid(colors[0]) }} />
        <span className={`${styles.glow} ${styles.glowRight}`} style={{ background: vivid(colors[1] ?? colors[0]) }} />
        {cards.map((c, j) => {
          const k = (j - (i % cards.length) + cards.length) % cards.length; // 0 front, 1 behind on the right, last behind on the left
          return (
            <motion.div
              key={c.id}
              className={styles.slot}
              style={{ zIndex: k === 0 ? 1 : 0 }}
              inert={k !== 0}
              initial={false}
              animate={k === 0 ? POSE.front : k === 1 ? POSE.right : POSE.left}
              transition={{ duration: duration.swipe, ease: ease.enter }}
            >
              <motion.button
                ref={k === 0 ? front : undefined}
                type="button"
                className={styles.front}
                aria-label={`Open ${c.name}`}
                drag="x"
                dragSnapToOrigin
                whileDrag={{ scale: 1.02 }}
                onPointerDown={() => (dragged.current = false)}
                onDragStart={() => (dragged.current = true)}
                onDragEnd={onDragEnd}
                // Releasing a mouse drag also fires a click: only a real tap (or Enter, detail 0) opens the card.
                onClick={(e) => (dragged.current && e.detail ? undefined : open())}
              >
                <Tilt className={k === 0 ? styles.lean : undefined}>
                  <img src={imageSize(c.image, "normal") ?? undefined} alt="" draggable={false} />
                </Tilt>
              </motion.button>
            </motion.div>
          );
        })}
      </div>
      {/* New key = new card: name, subtitle, badges and price appear again (Figma text reveal). */}
      <motion.div key={card.id} className={styles.caption} initial="hidden" animate="show">
        <h2 className="t-title-l" aria-label={name.title}>
          <Letters text={name.title} />
        </h2>
        {name.subtitle && (
          <motion.span className={`${styles.muted} t-subtitle-m`} variants={subtitleBlock}>
            {name.subtitle}
          </motion.span>
        )}
        <span className={styles.badges}>
          {colors.map((c, n) => (
            <motion.span key={c} custom={n} variants={badgeItem}>
              <ColorBadge color={c} />
            </motion.span>
          ))}
        </span>
        <motion.span className={styles.price} custom={colors.length} variants={badgeItem}>
          <PriceTag amount={card.priceEur} />
        </motion.span>
      </motion.div>
      {cards.length > 1 && <PageDots count={cards.length} active={i % cards.length} />}
      <p className={`${styles.faint} ${styles.hint} t-caption`}>Featured · swipe to browse, tap to open</p>
    </section>
  );
}

const BAR = { picked: 22, rest: 8 }; // px

/** Color Identity: tap a colour to see how many of your copies carry it. */
function ColorIdentity({ groups }: { groups: CopyGroup[] }) {
  const counts = colorIdentity(groups);
  const [picked, setPicked] = useState(() => counts.reduce((a, b) => (b.count > a.count ? b : a)).color);
  const shown = counts.find((x) => x.color === picked)!;
  const label = picked === "C" ? "colorless" : colorNames([picked]).toLowerCase();
  return (
    <section className={styles.identity}>
      <div className={styles.identityHead}>
        <h2 className="t-body-l">Color identity</h2>
        <span className={`${styles.faint} t-caption`}>Tap a color</span>
      </div>
      <p className={styles.identityValue}>
        <Count value={shown.count} />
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
            <motion.span
              className={styles.bar}
              initial={false}
              animate={{ height: x.color === picked ? BAR.picked : BAR.rest }}
              transition={{ duration: duration.base, ease: ease.standard }}
              style={{ background: `var(--mana-${x.color === picked ? "" : "dim-"}${manaVar[x.color]})` }}
            />
            <span className={`${x.color === picked ? "" : styles.faint} t-micro`}>{x.color}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

const ROLL = 16; // px
/** A number that rolls to its new value: up when it grows, down when it drops. */
function Count({ value }: { value: number }) {
  const [last, setLast] = useState({ value, up: true });
  if (last.value !== value) setLast({ value, up: value > last.value });
  const from = last.up ? ROLL : -ROLL;
  return (
    <span className={`${styles.count} t-number`}>
      <AnimatePresence mode="popLayout" initial={false} custom={from}>
        <motion.span
          key={value}
          className={styles.countValue}
          custom={from}
          variants={{ in: (d: number) => ({ y: d, opacity: 0, filter: "blur(4px)" }), on: { y: 0, opacity: 1, filter: "blur(0px)" }, out: (d: number) => ({ y: -d, opacity: 0, filter: "blur(4px)" }) }}
          initial="in"
          animate="on"
          exit="out"
          transition={{ duration: duration.base, ease: ease.emphasized }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
