import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Icon } from "../../components/icons/Icon";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { PriceSource } from "../../components/ui/PriceSource";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { missingToWishlist, swapCard, type Deck } from "../../services/omiku/decks";
import { useWishlist } from "../collection";
import { save } from "../collection/data";
import { refreshDecks, useDeck, useOwnedCards } from "./data";
import { findSwaps, missingCards } from "./deckStats";
import styles from "./Missing.module.css";

function useDeckPage(render: (deck: Deck) => React.ReactNode) {
  const id = Number(useParams().id);
  const deck = useDeck(id);
  return (
    <Screen>
      <DetailHeader parent={`/deck/${id}`} />
      {deck.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading deck">
          <Spinner />
        </div>
      ) : deck.isError ? (
        <EmptyState icon="alert" title="Can't open this deck" text={userMessage(deck.error)} primary={{ label: "Try again", onPress: () => deck.refetch() }} />
      ) : (
        render(deck.data)
      )}
    </Screen>
  );
}

/** Missing cards (/deck/:id/missing): what the deck still needs, the wishlist, and swaps with cards you own. */
export function MissingPage() {
  return useDeckPage((deck) => <Missing deck={deck} />);
}

function Missing({ deck }: { deck: Deck }) {
  const navigate = useNavigate();
  const wishlist = useWishlist();
  const owned = useOwnedCards();
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const missing = missingCards(deck);
  const wished = new Set((wishlist.data ?? []).map((w) => w.oracleId));
  const notWished = missing.filter((m) => !wished.has(m.row.oracleId));
  const total = missing.reduce((n, m) => n + (m.row.priceEur ?? 0) * m.n, 0);
  const swaps = owned.data ? findSwaps(missing.map((m) => m.row), owned.data, deck) : [];
  const saving = swaps.reduce((n, s) => n + (s.missing.priceEur ?? 0) * s.missing.qty, 0);
  const forDeck = (wishlist.data ?? []).filter((w) => w.deckId === deck.id).length;

  const addAll = async () => {
    setBusy(true);
    const ok = await save(() => missingToWishlist(deck.id, notWished.map((m) => m.row.oracleId)));
    if (ok) await refreshDecks();
    setBusy(false);
    if (ok) toast({ label: `${notWished.length} added to your wishlist`, icon: "star" });
  };

  if (!missing.length)
    return <EmptyState icon="check" title="Nothing missing" text={`You own every card of ${deck.name}.`} primary={{ label: "Back to the deck", onPress: () => navigate(`/deck/${deck.id}`) }} />;

  return (
    <>
      <div className={styles.page}>
        <PageHeader title="Missing cards" />
        <div className={styles.summary}>
          <span className="t-title-s">
            {missing.length} missing · {formatPrice(total)}
          </span>
          <span className={styles.summaryLine}>
            <span className={`${styles.muted} t-body-s`}>
              {deck.name} · {notWished.length ? (notWished.length === missing.length ? "not in your wishlist yet" : `${missing.length - notWished.length} in your wishlist`) : `all ${missing.length} in your wishlist`}
            </span>
            <PriceSource />
          </span>
        </div>
        {swaps.length > 0 && (
          <div className={styles.group}>
            <FieldRow label="Swap with cards you own" value={`${swaps.length} · save ${formatPrice(saving)}`} onPress={() => navigate(`/deck/${deck.id}/swaps`)} />
          </div>
        )}
        <section className={styles.section}>
          <h2 className={`${styles.muted} t-body-s`}>Cards</h2>
          <div className={styles.group}>
            {(showAll ? missing : missing.slice(0, 5)).map(({ row, n }) => (
              <FieldRow
                key={row.oracleId}
                label={n > 1 ? `${n} × ${row.name}` : row.name}
                value={wished.has(row.oracleId) ? "In wishlist ✓" : formatPrice(row.priceEur)}
                onPress={() => row.printingId && navigate(`/card/${row.printingId}`)}
              />
            ))}
            {!showAll && missing.length > 5 && <FieldRow label={`Show all ${missing.length}`} onPress={() => setShowAll(true)} />}
          </div>
          <p className={`${styles.muted} t-caption`}>
            {notWished.length
              ? "Save them to your wishlist so you remember what to get."
              : `In your wishlist they sit under “For ${deck.name}”, so you always know why they’re there.`}
          </p>
        </section>
        {!notWished.length && (
          <div className={styles.group}>
            <FieldRow label="Open wishlist" value={`For ${deck.name} · ${forDeck}`} onPress={() => navigate("/collection/wishlist")} />
          </div>
        )}
      </div>
      {notWished.length > 0 && (
        <ActionBar primary={{ label: `Add ${notWished.length} to wishlist`, icon: "star", state: busy ? "loading" : "default", onPress: addAll }} />
      )}
    </>
  );
}

/** Swaps (/deck/:id/swaps): cards you own that can take the place of missing ones. */
export function SwapsPage() {
  return useDeckPage((deck) => <Swaps deck={deck} />);
}

function Swaps({ deck }: { deck: Deck }) {
  const navigate = useNavigate();
  const owned = useOwnedCards();
  const [busy, setBusy] = useState(false);
  const missing = missingCards(deck);
  if (owned.isPending)
    return (
      <div className={styles.loading} role="status" aria-label="Looking at your collection">
        <Spinner />
      </div>
    );
  const swaps = owned.data ? findSwaps(missing.map((m) => m.row), owned.data, deck) : [];
  const saving = swaps.reduce((n, s) => n + (s.missing.priceEur ?? 0) * s.missing.qty, 0);
  const copies = (oracleId: string) => (owned.data ?? []).filter((o) => o.oracleId === oracleId).reduce((n, o) => n + o.free, 0);

  const apply = async (list: typeof swaps) => {
    setBusy(true);
    const ok = await save(async () => {
      for (const s of list) await swapCard(deck.id, s.missing, s.owned);
    });
    if (ok) await refreshDecks();
    setBusy(false);
    if (!ok) return;
    toast({ label: list.length === 1 ? `${list[0].owned.name} is in the deck` : `${list.length} swaps done`, icon: "swap" });
    if (list.length === swaps.length) navigate(`/deck/${deck.id}`, { replace: true });
  };

  if (!swaps.length)
    return <EmptyState icon="swap" title="No swaps found" text="None of your free cards does the same job as a missing one." primary={{ label: "Back", onPress: () => navigate(-1) }} />;

  return (
    <>
      <div className={styles.page}>
        <PageHeader title="From your collection" />
        <div className={styles.summary}>
          <span className="t-title-s">Save {formatPrice(saving)}</span>
          <span className={`${styles.muted} t-body-s`}>
            {swaps.length} {swaps.length === 1 ? "card you own can" : "cards you own can"} replace missing ones
          </span>
        </div>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className="t-subtitle-m">Swaps</h2>
            <span className={`${styles.muted} t-caption`}>
              {swaps.length} of {missing.length} missing
            </span>
          </div>
          {swaps.map((s) => (
            <button key={s.missing.oracleId} type="button" className={styles.swap} disabled={busy} onClick={() => void apply([s])}>
              {s.owned.image ? <img className={styles.thumb} src={s.owned.image} alt="" /> : <span className={styles.thumb} />}
              <span className={styles.swapText}>
                <span className="t-subtitle-m">{s.owned.name}</span>
                <span className={`${styles.muted} t-caption`}>Instead of {s.missing.name}</span>
                <span className={`${styles.own} t-caption`}>
                  <Icon name="check" className={styles.check} /> You own {copies(s.owned.oracleId)}
                </span>
              </span>
              <span className="t-body-m">−{formatPrice((s.missing.priceEur ?? 0) * s.missing.qty)}</span>
              <Icon name="chevron" className={styles.chevron} />
            </button>
          ))}
        </section>
        <p className={`${styles.muted} t-caption`}>Swapped cards go into the deck and leave your wishlist. Tap one to use just that swap.</p>
      </div>
      <ActionBar primary={{ label: `Use all ${swaps.length} ${swaps.length === 1 ? "swap" : "swaps"}`, state: busy ? "loading" : "default", onPress: () => apply(swaps) }} />
    </>
  );
}
