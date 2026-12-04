import { useState, type CSSProperties } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { Sheet } from "../../components/layout/Sheet";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { ManaSymbol, parseManaCost } from "../../components/mana/ManaSymbol";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { Menu, MenuItem } from "../../components/ui/Menu";
import { PillTabs } from "../../components/ui/PillTabs";
import { SectionTabs } from "../../components/ui/SectionTabs";
import { Spinner } from "../../components/ui/Spinner";
import { StatTile } from "../../components/ui/StatTile";
import { formatPriceWhole } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { deckToText, deleteDeck, duplicateDeck, imageSize, readTags, updateDeck, type Deck, type DeckCard } from "../../services/omiku/decks";
import { save } from "../collection/data";
import { ArtistCredits } from "./ArtistCredits";
import { DeckBox } from "./DeckBox";
import { accountId } from "../auth/account";
import { CommentsSheet, SocialBar, useDeckSocial } from "../friends/Social";
import { postDeck } from "../../services/omiku/social";
import { BracketSheet } from "./BracketSheet";
import { TextSheet } from "./DeckDetailsPage";
import { refreshDecks, useDeck, useGameChangers } from "./data";
import { Insights } from "./Insights";
import { estimateBracket, missingCards } from "./deckStats";
import { countCards, groupByType } from "./sections";
import { openCardInDeck } from "./DeckSheets";
import styles from "./DeckPage.module.css";

/** Deck page (/deck/:id): box, identity, stats, decklist by type. Tabs and type filter live in the URL (replace). */
export function DeckPage({ paneId }: { paneId?: number } = {}) {
  const params = useParams();
  const id = paneId ?? Number(params.id);
  const deck = useDeck(id);
  if (deck.isPending)
    return (
      <Screen>
        <DetailHeader parent="/decks" />
        <div className={styles.loading} role="status" aria-label="Loading deck">
          <Spinner />
        </div>
      </Screen>
    );
  if (deck.isError)
    return (
      <Screen>
        <DetailHeader parent="/decks" />
        <EmptyState icon="alert" title="Can't open this deck" text={userMessage(deck.error)} primary={{ label: "Try again", onPress: () => deck.refetch() }} />
      </Screen>
    );
  return <DeckView deck={deck.data} pane={paneId !== undefined} />;
}

/** A deck page. With owner it is someone else's deck: read only, with Clone deck instead of Edit deck. */
export function DeckView({ deck, owner, onClone, pane }: { deck: Deck; owner?: { id: string; name: string }; onClone?: () => void; pane?: boolean }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "insights" ? "insights" : "list";
  const filter = params.get("type") ?? "All";
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [bracketOpen, setBracketOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const social = useDeckSocial(deck.id);
  const share = async (text: string) => {
    if (!text.trim()) return setSharing(false);
    if (!(await save(() => postDeck(deck.id, text)))) return;
    setSharing(false);
    const link = `${window.location.origin}/u/${accountId()}/deck/${deck.id}`;
    toast({ label: "Shared with your friends", icon: "share", action: { label: "Copy link", onPress: () => void navigator.clipboard.writeText(link) } });
  };
  const [savingBracket, setSavingBracket] = useState(false);
  const gameChangers = useGameChangers();
  const estimate = gameChangers.data ? estimateBracket(deck.rows, gameChangers.data) : null;
  const declare = async (bracket: number) => {
    setSavingBracket(true);
    const ok = await save(() => updateDeck(deck.id, { bracket }));
    if (ok) await refreshDecks();
    setSavingBracket(false);
    if (ok) setBracketOpen(false);
  };
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  const commander = deck.rows.find((r) => r.commander);
  const main = deck.rows.filter((r) => !r.commander);
  const nonLands = main.filter((r) => !r.typeLine.includes("Land"));
  const value = deck.rows.reduce((n, r) => n + (r.priceEur ?? 0) * r.qty, 0);
  const avg = nonLands.reduce((n, r) => n + r.manaValue * r.qty, 0) / Math.max(1, nonLands.reduce((n, r) => n + r.qty, 0));
  // Physical decks miss what isn't reserved for them; virtual ones what you don't own at all.
  const missing = missingCards(deck).reduce((n, m) => n + m.n, 0);
  const groups = groupByType(deck.rows);
  const count = countCards;

  const exportList = async () => {
    try {
      await navigator.clipboard.writeText(deckToText(deck));
      toast({ label: "List copied. Paste it in Moxfield or Arena.", icon: "copy" });
    } catch {
      toast({ label: "Couldn't copy the list.", icon: "alert" });
    }
  };
  const togglePin = async () => {
    if (await save(() => updateDeck(deck.id, { pinned: !deck.pinned }))) {
      await refreshDecks();
      toast({ label: deck.pinned ? "Unpinned" : "Pinned to the top", icon: "pin" });
    }
  };
  // Your cards open the Card in deck sheet; someone else's open the card page.
  const open = (r: DeckCard) => (owner ? r.printingId && navigate(`/card/${r.printingId}`) : openCardInDeck(deck, r));
  const duplicate = async () => {
    let id = 0;
    if (!(await save(async () => void (id = await duplicateDeck(deck))))) return;
    await refreshDecks();
    navigate(`/deck/${id}`);
    toast({ label: `${deck.name} duplicated`, icon: "copy" });
  };
  const remove = async () => {
    if (!(await save(() => deleteDeck(deck.id)))) return;
    await refreshDecks();
    setDeleting(false);
    navigate("/decks", { replace: true });
    toast({ label: `${deck.name} deleted. Cards are back in your collection.`, icon: "trash" });
  };

  return (
    <>
      <div className={styles.glow} style={{ "--deck": `var(--deck-${deck.color})` } as CSSProperties} aria-hidden="true" />
      <Screen>
        <DetailHeader
          parent={owner ? `/u/${owner.id}` : "/decks"}
          back={!pane}
          action={
            owner ? undefined : <span className={styles.more}>
              <IconButton icon="more" label="Deck menu" expanded={menu} onPress={() => setMenu(true)} />
              {menu && <button type="button" className={styles.backdrop} aria-label="Close menu" onClick={() => setMenu(false)} />}
              {menu && (
                <span className={styles.menu}>
                  <Menu label="Deck menu" onClose={() => setMenu(false)}>
                    <MenuItem icon="pin" title={deck.pinned ? "Unpin" : "Pin to the top"} subtitle="In your decks" onSelect={() => (setMenu(false), void togglePin())} />
                    <MenuItem icon="download" title="Export list" subtitle="Text · Moxfield, Arena" onSelect={() => (setMenu(false), void exportList())} />
                    <MenuItem icon="share" title="Share" subtitle="A message for your friends' feed" onSelect={() => (setMenu(false), setSharing(true))} />
                    <MenuItem icon="copy" title="Duplicate" subtitle="Same cards and settings" onSelect={() => (setMenu(false), void duplicate())} />
                    <MenuItem icon="trash" title="Delete deck" subtitle="Cards go back to your collection" destructive onSelect={() => (setMenu(false), setDeleting(true))} />
                  </Menu>
                </span>
              )}
            </span>
          }
        />
        <div className={styles.content}>
          <div className={styles.hero}>
            {commander?.image && <img className={styles.peek} src={imageSize(commander.image, "normal") ?? undefined} alt="" />}
            <span className={styles.tilt}>
              <DeckBox deck={deck} size="hero" />
            </span>
          </div>

          <div className={styles.identity}>
            <div className={styles.badges}>
              {(deck.colors.length ? deck.colors : (["C"] as const)).map((c) => (
                <ColorBadge key={c} color={c} />
              ))}
            </div>
            <div className={styles.badges}>
              {owner ? (
                deck.bracket && <Badge label={`Bracket ${deck.bracket}`} />
              ) : (
                <button type="button" className={styles.badgeButton} onClick={() => setBracketOpen(true)}>
                  <Badge label={deck.bracket ? `Bracket ${deck.bracket}` : "Declare bracket"} />
                </button>
              )}
              {readTags(deck.playstyle).map((t) => (
                <Badge key={t} label={t} />
              ))}
            </div>
            {deck.description && <p className={`${styles.description} t-body-s`}>{deck.description}</p>}
            {owner && <p className={`${styles.muted} t-body-s`}>by {owner.name}</p>}
            {social.data && (
              <span className={styles.social}>
                <SocialBar deckId={deck.id} social={social.data} onComments={() => setCommentsOpen(true)} />
              </span>
            )}
          </div>

          <div className={styles.stats}>
            <StatTile value={formatPriceWhole(value)} label="Value" />
            <StatTile value={avg.toFixed(1)} label="Avg cost" />
            <StatTile value={missing} label="Missing" onPress={missing && !owner ? () => navigate(`/deck/${deck.id}/missing`) : undefined} />
            {/* shortcut: games played come with Play (step 9). */}
            <StatTile value={deck.cards} label="Cards" />
          </div>

          <SectionTabs
            label="Deck sections"
            tabs={[
              { label: "Decklist", value: "list" },
              { label: "Insights", value: "insights" },
            ]}
            value={tab}
            onChange={(t) => set({ tab: t === "list" ? null : t })}
          />

          {tab === "list" && !main.length ? (
            <EmptyState icon="deck-box" title="Your deck is empty" text={`${100 - deck.cards} cards to add. Find them in your collection or discover new ones in Edit deck.`} />
          ) : tab === "insights" ? (
            <Insights deck={deck} estimate={estimate} onDeclare={() => !owner && setBracketOpen(true)} />
          ) : (
            <>
              <div className={styles.pills}>
                <PillTabs
                  label="Card type"
                  options={[{ label: "All", value: "All" }, ...groups.map((g) => ({ label: `${g.label} ${count(g.rows)}`, value: g.label }))]}
                  value={groups.some((g) => g.label === filter) ? filter : "All"}
                  onChange={(v) => set({ type: v === "All" ? null : v })}
                />
              </div>
              <p className={`${styles.muted} t-body-s`}>
                Mana cost · {deck.cards} {deck.cards === 1 ? "card" : "cards"}
              </p>
              {commander && filter === "All" && <Group label="Commander" rows={deck.rows.filter((r) => r.commander)} onOpen={open} />}
              {groups
                .filter((g) => filter === "All" || g.label === filter)
                .map((g) => (
                  <Group key={g.label} label={g.label} rows={g.rows} onOpen={open} />
                ))}
            </>
          )}
          <ArtistCredits printingIds={[deck.artPrintingId]} />
        </div>
      </Screen>
      <ActionBar
        primary={owner ? { label: "Clone deck", icon: "copy", onPress: () => onClone?.() } : main.length ? { label: "Edit deck", icon: "edit", onPress: () => navigate(`/deck/${deck.id}/edit`) } : { label: "Add cards", icon: "plus", onPress: () => navigate(`/deck/${deck.id}/edit?tab=collection`) }}
      />
      {estimate && !owner && (
        <BracketSheet
          key={`${deck.bracket}:${estimate.bracket}`}
          open={bracketOpen}
          onClose={() => setBracketOpen(false)}
          estimate={estimate}
          declared={deck.bracket}
          busy={savingBracket}
          media={commander?.image && <img className={styles.sheetThumb} src={commander.image} alt="" />}
          onSave={(b) => void declare(b)}
        />
      )}
      <CommentsSheet deckId={deck.id} open={commentsOpen} onClose={() => setCommentsOpen(false)} />
      {!owner && <TextSheet open={sharing} onClose={() => setSharing(false)} title="Share with your friends" value="" multiline max={500} action="Post" onSave={(t) => void share(t)} />}
      <Sheet open={deleting} onClose={() => setDeleting(false)} title="Delete deck?" subtitle="Cards go back to your collection.">
        <div className={styles.confirm}>
          <Button variant="secondary" onPress={() => setDeleting(false)}>
            Keep it
          </Button>
          <Button variant="danger" icon="trash" onPress={remove}>
            Delete deck
          </Button>
        </div>
      </Sheet>
    </>
  );
}

function Group({ label, rows, onOpen }: { label: string; rows: DeckCard[]; onOpen: (r: DeckCard) => void }) {
  return (
    <section className={styles.group}>
      <div className={styles.groupHead}>
        <h2 className="t-subtitle-m">{label}</h2>
        <span className={`${styles.muted} t-body-s`}>{rows.reduce((n, r) => n + r.qty, 0)}</span>
      </div>
      <div className={styles.cards}>
        {rows.map((r) => (
          <button key={r.oracleId} type="button" className={styles.card} onClick={() => onOpen(r)}>
            <span className={styles.art}>
              {r.image && <img src={imageSize(r.image, "normal") ?? undefined} alt="" loading="lazy" />}
              {r.qty > 1 && <span className={`${styles.qty} t-caption`}>×{r.qty}</span>}
            </span>
            <span className={`${styles.cardName} t-body-m`}>{r.name}</span>
            <span className={`${styles.cardMeta} t-caption`}>
              {parseManaCost(r.manaCost).map((s, i) => (
                <ManaSymbol key={i} symbol={s} size={12} />
              ))}
              <span>· {r.typeLine.split(" // ")[0]}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
