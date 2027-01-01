import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { PriceSource } from "../../components/ui/PriceSource";
import { LongList } from "../../components/ui/LongList";
import { SearchField } from "../../components/ui/SearchField";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { cloneDeck, type Deck } from "../../services/omiku/decks";
import type { Person } from "../../services/omiku/friends";
import { useAccount } from "../auth/account";
import { useCard } from "../cards/useCard";
import { save } from "../collection/data";
import { ArtistCredits } from "../decks/ArtistCredits";
import { refreshDecks } from "../decks/data";
import { colorNames } from "../decks/deckStats";
import { DeckLink } from "../decks/DeckBox";
import { DeckCounts } from "./Social";
import { DeckView } from "../decks/DeckPage";
import { flyCard, stackOf } from "../cards/cardStack";
import { CardRow } from "../decks/Rows";
import { useCardsForMyDecks, useFriendCollection, usePlayer, usePlayerDeck, usePlayerDecks } from "./data";
import { RelationActions } from "./FriendsPage";
import { NewExchangeSheet } from "./ExchangePages";
import profile from "../profile/Profile.module.css";
import styles from "./Friends.module.css";

/** Friends · Player (/u/:user): someone's profile. Friends also see their collection and the cards that fit your decks. */
export function PlayerPage({ paneId }: { paneId?: string } = {}) {
  const params = useParams();
  const user = paneId ?? params.user ?? "";
  const navigate = useNavigate();
  const account = useAccount();
  const player = usePlayer(user);
  const decks = usePlayerDecks(user);
  const pet = useCard(player.data?.petPrintingId ?? "");
  const forMe = useCardsForMyDecks(user, !!player.data?.isFriend);
  const [exchanging, setExchanging] = useState(false);
  if (account.status === "account" && user === account.session.user.id) return <Navigate to="/me" replace />;

  const header = <DetailHeader parent="/friends" back={paneId === undefined} />;
  if (player.isPending)
    return (
      <Screen>
        {header}
        <div className={styles.loading} role="status" aria-label="Loading player">
          <Spinner />
        </div>
      </Screen>
    );
  if (player.isError || !player.data)
    return (
      <Screen>
        {header}
        <EmptyState
          icon="people"
          title={player.isError ? "Can't open this profile" : "This profile is private"}
          text={player.isError ? userMessage(player.error) : "Only their friends can see it."}
          primary={player.isError ? { label: "Try again", onPress: () => player.refetch() } : { label: "Find players", onPress: () => navigate("/friends/search") }}
        />
      </Screen>
    );

  const p = player.data;
  const all = decks.data ?? [];
  const spotlight = p.spotlight.map((id) => all.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
  const shown = spotlight.length ? spotlight : all.slice(0, 3);
  const more = all.filter((d) => !shown.includes(d));
  const asPerson: Person = { id: p.id, username: p.username, displayName: p.displayName, cardColor: p.cardColor, relation: p.isFriend ? "friend" : "none" };

  return (
    <Screen>
      {header}
      <div className={profile.page}>
        <section className={profile.card} data-theme={p.cardColor ?? undefined}>
          <div className={profile.who}>
            <Avatar name={p.username ?? p.displayName} size={64} />
            <div className={profile.names}>
              <span className="t-title-m">{p.displayName}</span>
              <span className={`${profile.soft} t-body-s`}>{[p.username && `@${p.username}`, p.colors.length > 0 && colorNames(p.colors)].filter(Boolean).join(" · ")}</span>
            </div>
          </div>
          <div className={profile.stats}>
            <span className={profile.stat}>
              <span className="t-title-m">{p.decks}</span>
              <span className="t-caption">Decks</span>
            </span>
            <span className={profile.stat}>
              <span className="t-title-m">{p.cards.toLocaleString("en-GB")}</span>
              <span className="t-caption">Cards</span>
            </span>
            <span className={profile.stat}>
              <span className="t-title-m">{p.friends}</span>
              <span className="t-caption">Friends</span>
            </span>
          </div>
          {p.bio && <p className="t-body-m">{p.bio}</p>}
          {p.isFriend && (
            <Button variant="secondary" icon="swap" className={profile.glassButton} onPress={() => setExchanging(true)}>
              Exchange
            </Button>
          )}
          {!p.isFriend && (
            <span className={styles.personAction}>
              <RelationActions person={asPerson} />
            </span>
          )}
        </section>

        {pet.data && (
          <Link to={`/card/${pet.data.id}`} className={profile.pet}>
            {pet.data.image && <img src={pet.data.image.normal} alt="" className={profile.petImage} />}
            <span className={profile.petText}>
              <span className={`${profile.muted} t-caption`}>Pet card</span>
              <span className="t-title-s">{pet.data.name}</span>
              <span className={`${profile.muted} t-body-s`}>{pet.data.setName}</span>
              {p.petNote && <span className="t-body-s">{p.petNote}</span>}
            </span>
          </Link>
        )}

        {shown.length > 0 && (
          <section className={profile.section}>
            <h2 className={`${profile.muted} t-body-s`}>Spotlight</h2>
            <div className={profile.shelf}>
              {shown.map((d) => (
                <span key={d.id} className={profile.big}>
                  <DeckLink deck={d} to={`/u/${p.id}/deck/${d.id}`} slot="profile" />
                  <DeckCounts deckId={d.id} />
                </span>
              ))}
            </div>
          </section>
        )}
        {more.length > 0 && (
          <section className={profile.section}>
            <h2 className={`${profile.muted} t-body-s`}>More decks · {more.length}</h2>
            <div className={profile.shelf}>
              {more.map((d) => (
                <span key={d.id} className={profile.small}>
                  <DeckLink deck={d} to={`/u/${p.id}/deck/${d.id}`} slot="profile" />
                  <DeckCounts deckId={d.id} />
                </span>
              ))}
            </div>
          </section>
        )}

        {p.isFriend && (
          <>
            <div className={profile.group}>
              <FieldRow label="Collection" value={`${p.cards.toLocaleString("en-GB")} cards shared`} onPress={() => navigate(`/u/${p.id}/collection`)} />
              <FieldRow label="Cards for your decks" value={forMe.data ? `${forMe.data.length} cards` : "…"} onPress={() => navigate(`/u/${p.id}/collection?tab=for`)} />
            </div>
            <p className={`${profile.muted} t-caption`}>Spare cards {p.displayName} owns that fit your decks or your wishlist.</p>
          </>
        )}
        <ArtistCredits printingIds={[...shown, ...more].map((d) => d.artPrintingId)} />
      </div>
      <NewExchangeSheet open={exchanging} onClose={() => setExchanging(false)} friend={{ id: p.id, name: p.username ?? p.displayName }} />
    </Screen>
  );
}

/** Friends · Player · Collection (/u/:user/collection?tab=for): everything they share, or what fits your decks. */
export function PlayerCollectionPage() {
  const { user = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "for" ? "for" : "all";
  const player = usePlayer(user);
  const all = useFriendCollection(user);
  const forMe = useCardsForMyDecks(user);
  const [q, setQ] = useState("");
  const name = player.data?.displayName ?? "Your friend";
  const list = (all.data ?? []).filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const copies = (all.data ?? []).reduce((n, c) => n + c.qty, 0);

  return (
    <Screen>
      <DetailHeader parent={`/u/${user}`} />
      <div className={styles.page}>
        <PageHeader title={`${name}’s collection`} subtitle={`${copies.toLocaleString("en-GB")} cards shared`} />
        <SegmentedControl
          label="Show"
          options={[
            { label: "All", value: "all" },
            { label: `For your decks${forMe.data ? ` · ${forMe.data.length}` : ""}`, value: "for" },
          ]}
          value={tab}
          onChange={(t) => setParams(t === "for" ? { tab: "for" } : {}, { replace: true })}
        />
        {tab === "all" ? (
          all.isPending ? (
            <div className={styles.loading} role="status" aria-label="Loading collection">
              <Spinner />
            </div>
          ) : (
            <>
              <SearchField value={q} onChange={setQ} placeholder="Filter cards" />
              <div>
                <LongList key={q} name="cards" items={list}>
                  {(c) => (
                    <Link key={c.printingId} to={`/card/${c.printingId}`} state={stackOf(list, c.printingId)} onClick={() => flyCard(c.printingId)} className={styles.cardLink}>
                      <CardRow id={c.printingId} image={c.image} name={c.name} manaCost="" typeLine={c.typeLine} detail={`${c.set.toUpperCase()} · #${c.number}${c.qty > 1 ? ` · ×${c.qty}` : ""}`} />
                    </Link>
                  )}
                </LongList>
              </div>
            </>
          )
        ) : forMe.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading">
            <Spinner />
          </div>
        ) : (
          <>
            <div>
              {(forMe.data ?? []).map((c) => (
                <Link key={c.oracleId} to={`/card/${c.printingId}`} state={stackOf(forMe.data ?? [], c.printingId)} onClick={() => flyCard(c.printingId)} className={styles.cardLink}>
                  <CardRow id={c.printingId} image={c.image} name={c.name} manaCost="" typeLine="" detail={[c.deckName ? `For your ${c.deckName}` : "On your wishlist", formatPrice(c.priceEur)].join(" · ")} />
                </Link>
              ))}
            </div>
            <p className={`${styles.muted} t-caption`}>Cards {name} owns but uses in none of their decks, that your decks or wishlist need. Ask at your next game.</p>
          </>
        )}
      </div>
    </Screen>
  );
}

/** A friend's deck (/u/:user/deck/:id): the deck page, read only, with Clone deck. */
export function PlayerDeckPage() {
  const { user = "", id } = useParams();
  const deck = usePlayerDeck(Number(id));
  const [cloning, setCloning] = useState(false);
  if (deck.isPending)
    return (
      <Screen>
        <DetailHeader parent={`/u/${user}`} />
        <div className={styles.loading} role="status" aria-label="Loading deck">
          <Spinner />
        </div>
      </Screen>
    );
  if (deck.isError || !deck.data)
    return (
      <Screen>
        <DetailHeader parent={`/u/${user}`} />
        <EmptyState icon="alert" title="Can't open this deck" text={deck.isError ? userMessage(deck.error) : "It's hidden or no longer there."} />
      </Screen>
    );
  return (
    <>
      <DeckView deck={deck.data.deck} owner={{ id: deck.data.ownerId, name: deck.data.ownerName }} onClone={() => setCloning(true)} />
      <CloneSheet open={cloning} onClose={() => setCloning(false)} deck={deck.data.deck} owner={deck.data.ownerName} />
    </>
  );
}

/** ⧉ Clone deck: what you own of it, what's missing, and whether the missing cards go on your wishlist. */
function CloneSheet({ open, onClose, deck, owner }: { open: boolean; onClose: () => void; deck: Deck; owner: string }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const missing = deck.rows.filter((r) => r.owned < r.qty);
  const missingCount = missing.reduce((n, r) => n + r.qty - r.owned, 0);
  const missingValue = missing.reduce((n, r) => n + (r.priceEur ?? 0) * (r.qty - r.owned), 0);
  const clone = async (wish: boolean) => {
    setBusy(true);
    let id = 0;
    const ok = await save(async () => void (id = await cloneDeck(deck, wish)));
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    onClose();
    toast({ label: `${deck.name} is in your decks`, icon: "deck-box" });
    navigate(`/deck/${id}`);
  };
  return (
    <Sheet open={open} onClose={onClose} closeButton title={`Clone ${deck.name}`} subtitle={`by ${owner} · ${deck.cards} cards`}>
      <div className={styles.clone}>
        <div className={styles.cloneSummary}>
          <span className="t-title-s">
            You own {deck.cards - missingCount} of {deck.cards} cards
          </span>
          <span className={styles.cloneLine}>
            <span className={`${styles.muted} t-body-s`}>
              {missingCount} missing · {formatPrice(missingValue)}
            </span>
            <PriceSource />
          </span>
        </div>
        {missing.length > 0 && (
          <p className={`${styles.muted} t-body-s`}>
            Missing: {missing.slice(0, 4).map((r) => r.name).join(", ")}
            {missing.length > 4 && ` +${missing.length - 4} more`}
          </p>
        )}
        {missingCount > 0 && (
          <Button state={busy ? "loading" : "default"} onPress={() => clone(true)}>
            {`Clone and add ${missing.length} to wishlist`}
          </Button>
        )}
        <Button variant={missingCount ? "secondary" : "primary"} state={busy ? "loading" : "default"} onPress={() => clone(false)}>
          Clone only
        </Button>
        <p className={`${styles.muted} t-caption`}>Missing cards stay marked in the deck. They leave your wishlist by themselves when you scan or import them.</p>
      </div>
    </Sheet>
  );
}
