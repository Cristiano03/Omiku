import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { IconButton } from "../../components/ui/IconButton";
import { Menu, MenuItem } from "../../components/ui/Menu";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { DropdownPill } from "../../components/ui/Small";
import { Stepper } from "../../components/ui/Stepper";
import { formatPrice } from "../../lib/formatPrice";
import {
  addCopies,
  addWish,
  listWishlist,
  removeWish,
  setQuantity,
  setWishQuantity,
} from "../../services/omiku/collection";
import type { Card } from "../../services/scryfall";
import { requireAccount } from "../auth/AccountNeeded";
import { getAccount } from "../auth/account";
import { addToCollection, useCollection } from "../collection";
import { save } from "../collection/data";
import { changeCard } from "../../services/omiku/decks";
import { refreshDecks, useDecks } from "../decks/data";
import { FindCardSheet } from "../search/FindCardSheet";
import { commanderOf, dispatch as playDispatch, useGame } from "../play/store";
import { colorNames } from "../decks/deckStats";
import { matchScan } from "./match";
import { frameInVideo, loadOcr, readCard, stopOcr } from "./ocr";
import { addScanned, clearScanned, removeScanned, useScanned } from "./session";
import { useCamera } from "./useCamera";
import styles from "./Scan.module.css";

type Mode = "single" | "continuous";
type Dest = "collection" | "wishlist" | { id: number; name: string }; // a deck
type Status =
  "preparing" | "searching" | "unreadable" | "notFound" | "ocrFailed";
const PILL: Record<Status, string> = {
  preparing: "Getting the scanner ready…",
  searching: "Hold the card inside the frame",
  unreadable: "Hold the card inside the frame",
  notFound: "Can't read this card",
  ocrFailed: "The scanner didn't load. Connect and reopen Scan.",
};
const PAUSE_MS = 700; // between two reads
const SAME_CARD_MS = 5000; // continuous: the same card in front of the camera is not added twice

const finishOf = (c: Card) =>
  (c.finishes.includes("nonfoil")
    ? "nonfoil"
    : c.finishes.includes("foil")
      ? "foil"
      : "etched") as "nonfoil" | "foil" | "etched";

/** Scan (/scan): the camera reads the card name and number; Single shows the card, Continuous adds it straight away. */
export function ScanPage() {
  const navigate = useNavigate();
  // Play · Scan commander (/scan?seat=N): the card becomes that seat's commander instead of being added.
  const [params] = useSearchParams();
  const game = useGame();
  const seatIndex =
    params.get("seat") === null ? null : Number(params.get("seat"));
  const seat = seatIndex !== null ? game?.players[seatIndex] : undefined;
  const cam = useCamera();
  const frame = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("single");
  const [dest, setDest] = useState<Dest>("collection");
  const [menu, setMenu] = useState(false);
  const [status, setStatus] = useState<Status>("preparing");
  const [result, setResult] = useState<Card | null>(null);
  const [qty, setQty] = useState(1);
  const [last, setLast] = useState<{ text: string; undo: () => void } | null>(
    null,
  );
  const [finding, setFinding] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const scanned = useScanned();
  const collection = useCollection();
  const decks = useDecks();
  const destLabel =
    dest === "collection"
      ? "Collection"
      : dest === "wishlist"
        ? "Wishlist"
        : dest.name;
  // The read loop must see the latest values without restarting.
  const live = useRef({
    mode,
    dest,
    paused: false,
    lastKey: "",
    lastAt: 0,
    misses: 0,
  });
  live.current.mode = mode;
  live.current.dest = dest;
  live.current.paused = !!result || finding || reviewing || menu;

  useEffect(() => {
    let stop = false;
    loadOcr().then(
      () => !stop && setStatus("searching"),
      () => !stop && setStatus("ocrFailed"),
    );
    return () => {
      stop = true;
      void stopOcr();
    };
  }, []);

  // Read loop: one frame at a time while the camera is on and nothing covers it.
  useEffect(() => {
    if (
      cam.state !== "on" ||
      (status !== "searching" &&
        status !== "unreadable" &&
        status !== "notFound")
    )
      return;
    let stop = false;
    (async () => {
      while (!stop) {
        await new Promise((r) => setTimeout(r, PAUSE_MS));
        const video = cam.video.current,
          box = frame.current;
        if (stop || live.current.paused || !video?.videoWidth || !box) continue;
        try {
          const found = await matchScan(
            await readCard(
              video,
              frameInVideo(video, box.getBoundingClientRect()),
            ),
          );
          if (stop || live.current.paused) continue;
          if (found === "unreadable")
            setStatus((s) => (s === "notFound" ? s : "unreadable"));
          else if (!found) {
            live.current.misses++;
            if (live.current.misses >= 2) setStatus("notFound");
          } else {
            live.current.misses = 0;
            setStatus("searching");
            navigator.vibrate?.(40);
            if (live.current.mode === "single") {
              setQty(1);
              setResult(found.card);
            } else if (
              found.card.id !== live.current.lastKey ||
              Date.now() - live.current.lastAt > SAME_CARD_MS
            ) {
              live.current.lastKey = found.card.id;
              live.current.lastAt = Date.now();
              void add(found.card, 1);
            }
          }
        } catch {
          // A failed read (network, OCR) just tries again with the next frame.
        }
      }
    })();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the loop reads live values through `live`
  }, [cam.state, status === "preparing" || status === "ocrFailed"]);

  /** Saves to the destination, notes it in the session and offers Undo. */
  async function add(card: Card, n: number): Promise<boolean> {
    if (getAccount().status !== "account") {
      requireAccount(() => undefined);
      return false;
    }
    const to = live.current.dest;
    let undo: () => Promise<unknown>;
    const ok = await save(async () => {
      if (to === "collection") {
        const row = await addCopies({
          printingId: card.id,
          qty: n,
          finish: finishOf(card),
          condition: "NM",
        });
        undo = () => setQuantity(row.id, row.qty - n);
      } else if (typeof to === "object") {
        // A scanned card is in your hands: it joins the collection and goes into the deck.
        const row = await addCopies({
          printingId: card.id,
          qty: n,
          finish: finishOf(card),
          condition: "NM",
        });
        await changeCard(to.id, card, n);
        undo = async () => {
          await changeCard(to.id, card, -n);
          await setQuantity(row.id, row.qty - n);
        };
        void refreshDecks();
      } else {
        await addWish(card.id, card.oracleId);
        undo = async () => {
          const w = (await listWishlist()).find(
            (x) => x.oracleId === card.oracleId,
          );
          if (w)
            await (w.qtyWanted > 1
              ? setWishQuantity(w.id, w.qtyWanted - 1)
              : removeWish(w.id));
        };
      }
    });
    if (!ok) return false;
    const key = `${card.id}:${Date.now()}`;
    addScanned({
      key,
      name: card.name,
      set: card.set,
      image: card.image?.small,
      priceEur: card.priceEur,
      qty: n,
      to: typeof to === "object" ? to.name : to,
    });
    setLast({
      text: `${card.name} added`,
      undo: () => {
        setLast(null);
        removeScanned(key);
        void save(undo);
      },
    });
    return true;
  }

  useEffect(() => {
    if (!last) return;
    const t = setTimeout(() => setLast(null), 4000);
    return () => clearTimeout(t);
  }, [last]);

  const total = scanned.reduce((n, s) => n + (s.priceEur ?? 0) * s.qty, 0);
  const copies = scanned.reduce((n, s) => n + s.qty, 0);
  const owned = result
    ? (collection.data ?? [])
        .filter((g) => g.name === result.name)
        .reduce((n, g) => n + g.qty, 0)
    : 0;

  if (cam.state === "blocked" || cam.state === "missing")
    return (
      <main className={styles.blocked}>
        <header className={styles.top}>
          <IconButton icon="close" label="Close" onPress={() => navigate(-1)} />
          <h1 className="t-title-s">Scan</h1>
          <span className={styles.spacer} />
        </header>
        <EmptyState
          icon="camera"
          title={
            cam.state === "blocked" ? "Allow camera access" : "No camera found"
          }
          text={
            cam.state === "blocked"
              ? "Scanning reads cards through the camera. Turn it on in Settings, or search cards by name."
              : "Scanning needs a camera. Search cards by name instead."
          }
          primary={
            cam.state === "blocked"
              ? { label: "Try again", onPress: cam.retry }
              : undefined
          }
          secondary={{
            label: "Search by name",
            icon: "search",
            onPress: () => setFinding(true),
          }}
        />
        <FindCardSheet
          open={finding}
          onClose={() => setFinding(false)}
          onPick={(c) => (setFinding(false), setResult(c))}
        />
      </main>
    );

  return (
    <main className={styles.scan}>
      <video
        ref={cam.video}
        className={styles.feed}
        playsInline
        muted
        autoPlay
        aria-hidden="true"
      />
      <div className={styles.overlay}>
        <header className={styles.top}>
          <IconButton icon="close" label="Close" onPress={() => navigate(-1)} />
          {seat ? (
            <span className={`${styles.pill} t-body-s`}>
              For {seat.me ? "you" : seat.name} · seat {seatIndex! + 1}
            </span>
          ) : (
            <div className={styles.dest}>
              <DropdownPill
                label={destLabel}
                expanded={menu}
                onPress={() => setMenu(true)}
              />
              {menu && (
                <button
                  type="button"
                  className={styles.menuBackdrop}
                  aria-label="Close menu"
                  onClick={() => setMenu(false)}
                />
              )}
              {menu && (
                <div className={styles.menu}>
                  <Menu
                    label="Add scanned cards to"
                    onClose={() => setMenu(false)}
                  >
                    <MenuItem
                      icon="collection"
                      title="Collection"
                      subtitle="Cards you own"
                      selected={dest === "collection"}
                      onSelect={() => (setDest("collection"), setMenu(false))}
                    />
                    <MenuItem
                      icon="star"
                      title="Wishlist"
                      subtitle="Cards you want"
                      selected={dest === "wishlist"}
                      onSelect={() => (setDest("wishlist"), setMenu(false))}
                    />
                    {(decks.data ?? [])
                      .filter((d) => !d.archived)
                      .map((d) => (
                        <MenuItem
                          key={d.id}
                          icon="deck-box"
                          title={d.name}
                          subtitle={`Deck · ${d.cards} of 100`}
                          selected={
                            typeof dest === "object" && dest.id === d.id
                          }
                          onSelect={() => (
                            setDest({ id: d.id, name: d.name }),
                            setMenu(false)
                          )}
                        />
                      ))}
                  </Menu>
                </div>
              )}
            </div>
          )}
          {cam.canTorch ? (
            <IconButton
              icon="flash"
              label={cam.torch ? "Torch off" : "Torch on"}
              pressed={cam.torch}
              onPress={cam.toggleTorch}
            />
          ) : (
            <span className={styles.spacer} />
          )}
        </header>

        <div ref={frame} className={styles.frame} aria-hidden="true">
          <span className={styles.corner} />
          <span className={styles.corner} />
          <span className={styles.corner} />
          <span className={styles.corner} />
        </div>

        <div className={styles.status} aria-live="polite">
          {last ? (
            <span className={`${styles.pill} ${styles.added} t-body-s`}>
              <Icon name="deck-box" className={styles.pillIcon} />
              {last.text}
              <button
                type="button"
                className={`${styles.undo} t-body-s`}
                onClick={last.undo}
              >
                Undo
              </button>
            </span>
          ) : (
            <span className={`${styles.pill} t-caption`}>{PILL[status]}</span>
          )}
          {status === "notFound" && !last && (
            <>
              <p className={`${styles.hint} t-body-s`}>
                Tilt foils away from the light and fill the frame.
              </p>
              <Button
                variant="secondary"
                icon="search"
                onPress={() => setFinding(true)}
              >
                Search by name
              </Button>
            </>
          )}
        </div>

        {!seat && (
          <div className={styles.bottom}>
            <SegmentedControl
              label="Scan mode"
              options={[
                { label: "Single", value: "single" },
                { label: "Continuous", value: "continuous" },
              ]}
              value={mode}
              onChange={(m) =>
                m === "continuous"
                  ? requireAccount(() => setMode(m))
                  : setMode(m)
              }
            />
            <button
              type="button"
              className={styles.session}
              onClick={() => setReviewing(true)}
              disabled={!scanned.length}
            >
              <span className={styles.sessionText}>
                <span className="t-title-s">{copies} scanned</span>
                <span className={`${styles.muted} t-body-s`}>
                  {formatPrice(total)} total
                </span>
              </span>
              <span className="t-body-m">Review</span>
              <Icon name="chevron" className={styles.chevron} />
            </button>
          </div>
        )}
      </div>

      {/* Single: the recognized card. */}
      <Sheet
        open={!!result}
        onClose={() => setResult(null)}
        title={result?.name ?? ""}
        subtitle={
          result
            ? `${result.setName} · #${result.number} · ${formatPrice(result.priceEur)}`
            : undefined
        }
      >
        {result && seat ? (
          <div className={styles.result}>
            <p className={`${styles.muted} t-body-s`}>
              {result.canBeCommander
                ? `Commander · ${colorNames(result.colors)}`
                : "This card can't be a commander. Scan a legendary creature."}
            </p>
            <Button
              icon="plus"
              state={result.canBeCommander ? "default" : "disabled"}
              onPress={() => {
                playDispatch({
                  type: "SEAT_CHANGED",
                  seat: seatIndex!,
                  patch: { commander: commanderOf(result) },
                });
                navigate(-1);
              }}
            >
              {`Use for ${seat.me ? "you" : seat.name}`}
            </Button>
          </div>
        ) : (
          result && (
            <div className={styles.result}>
              {owned > 0 && (
                <p className={`${styles.muted} t-body-s`}>You own {owned}</p>
              )}
              <div className={styles.group}>
                <FieldRow
                  label="Details"
                  value={`${result.set.toUpperCase()} #${result.number} · ${finishOf(result) === "nonfoil" ? "Normal" : finishOf(result) === "foil" ? "Foil" : "Etched"} · Near Mint`}
                  onPress={() => {
                    const c = result;
                    setResult(null);
                    addToCollection(c);
                  }}
                />
              </div>
              <div className={styles.actions}>
                <Stepper label="Copies" value={qty} min={1} onChange={setQty} />
                <Button
                  icon="plus"
                  onPress={async () => {
                    if (await add(result, qty)) setResult(null);
                  }}
                >
                  {dest === "collection"
                    ? "Add to collection"
                    : dest === "wishlist"
                      ? "Add to wishlist"
                      : "Add to deck"}
                </Button>
              </div>
            </div>
          )
        )}
      </Sheet>

      <FindCardSheet
        open={finding}
        onClose={() => setFinding(false)}
        onPick={(c) => (setFinding(false), setQty(1), setResult(c))}
      />

      <Sheet
        open={reviewing}
        onClose={() => setReviewing(false)}
        closeButton
        title={`${copies} scanned`}
        subtitle={`${formatPrice(total)} total`}
      >
        <div className={styles.review}>
          {scanned.map((s) => (
            <div key={s.key} className={styles.scannedRow}>
              {s.image ? (
                <img className={styles.thumb} src={s.image} alt="" />
              ) : (
                <span className={styles.thumb} />
              )}
              <span className={styles.sessionText}>
                <span className="t-body-m">
                  {s.qty} × {s.name}
                </span>
                <span className={`${styles.muted} t-caption`}>
                  {s.set.toUpperCase()} ·{" "}
                  {s.to === "collection"
                    ? "Collection"
                    : s.to === "wishlist"
                      ? "Wishlist"
                      : s.to}
                </span>
              </span>
              <span className="t-body-m">{formatPrice(s.priceEur)}</span>
            </div>
          ))}
          <Button
            variant="secondary"
            onPress={() => {
              clearScanned();
              setReviewing(false);
              toast({
                label: "Session cleared. Your cards stay saved.",
                icon: "check",
              });
            }}
          >
            Start a new session
          </Button>
        </div>
      </Sheet>
    </main>
  );
}
