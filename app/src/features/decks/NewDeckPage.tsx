import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import type { ManaColor } from "../../components/mana/ManaSymbol";
import { EmptyState } from "../../components/ui/EmptyState";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { createDeck, suggestedColor, type DeckColor } from "../../services/omiku/decks";
import { splitName, type Card } from "../../services/scryfall";
import { useCard } from "../cards/useCard";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { setDraft } from "../import/store";
import { useCardSearch } from "../search/useCardSearch";
import { BoxColorSheet } from "./BoxColorSheet";
import { refreshDecks, useDecks } from "./data";
import { CardRow } from "./Rows";
import styles from "./NewDeck.module.css";

const COLOR_NAME: Record<ManaColor, string> = { W: "White", U: "Blue", B: "Black", R: "Red", G: "Green", C: "Colorless" };
export const colorNames = (c: ManaColor[]) => (c.length ? c.map((x) => COLOR_NAME[x]).join("–") : "Colorless");

/** New deck (/decks/new): 1 · choose the commander, 2 (?commander=printing id) · how to start, then the box colour. */
export function NewDeckPage() {
  const [params] = useSearchParams();
  const commander = params.get("commander") ?? "";
  return (
    <Screen>
      <DetailHeader parent="/decks" />
      <div className={styles.page}>{commander ? <Start printingId={commander} /> : <ChooseCommander />}</div>
    </Screen>
  );
}

function ChooseCommander() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const search = useCardSearch(text.trim() ? `${text} is:commander game:paper` : "");
  const collection = useCollection();
  const decks = useDecks();
  const pick = (printingId: string) => navigate(`/decks/new?commander=${printingId}`);
  // shortcut: "legend you own" = a legendary creature in the collection; planeswalkers that can lead show up in search.
  const legends = [...new Map((collection.data ?? []).filter((g) => /Legendary.*Creature/.test(g.typeLine)).map((g) => [g.name, g])).values()];
  const leads = (name: string) => decks.data?.find((d) => d.commanders.split(" + ").includes(name));
  const ownedNames = new Set((collection.data ?? []).map((g) => g.name));

  return (
    <>
      <PageHeader title="New deck" subtitle="Step 1 of 3 · Choose your commander" />
      <SearchField value={text} onChange={setText} placeholder="Search a legendary creature" />
      {text.trim() ? (
        <section className={styles.section}>
          <div className={styles.head}>
            <h2 className="t-subtitle-m">Results</h2>
            {search.data && <span className={`${styles.muted} t-body-s`}>{search.data.pages[0].total} legends</span>}
          </div>
          {search.isFetching && !search.data ? (
            <div className={styles.loading} role="status" aria-label="Searching">
              <Spinner />
            </div>
          ) : search.isError ? (
            <p className={`${styles.muted} t-body-s`}>{userMessage(search.error)}</p>
          ) : (
            <div>
              {(search.data?.pages.flatMap((p) => p.cards) ?? []).slice(0, 30).map((c) => (
                <CardRow
                  key={c.id}
                  image={c.image?.small ?? null}
                  name={c.name}
                  manaCost={c.manaCost}
                  typeLine={c.typeLine}
                  detail={ownedNames.has(c.name) ? "Owned" : `Not in your collection · ${formatPrice(c.priceEur)}`}
                  onOpen={() => pick(c.id)}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        legends.length > 0 && (
          <section className={styles.section}>
            <div className={styles.head}>
              <h2 className="t-subtitle-m">From your collection</h2>
              <span className={`${styles.muted} t-body-s`}>
                {legends.length} {legends.length === 1 ? "legend" : "legends"} you own
              </span>
            </div>
            <div>
              {legends.map((g) => {
                const deck = leads(g.name);
                return (
                  <CardRow
                    key={g.name}
                    image={g.image}
                    name={g.name}
                    manaCost=""
                    typeLine={g.typeLine}
                    detail={["Owned", g.finish !== "nonfoil" && (g.finish === "foil" ? "Foil" : "Etched"), deck ? `leads ${deck.name}` : "not leading a deck yet"].filter(Boolean).join(" · ")}
                    onOpen={() => pick(g.printingId)}
                  />
                );
              })}
            </div>
          </section>
        )
      )}
    </>
  );
}

type Way = "import" | "empty";

function Start({ printingId }: { printingId: string }) {
  const navigate = useNavigate();
  const card = useCard(printingId);
  const [way, setWay] = useState<Way | null>(null);
  const [busy, setBusy] = useState(false);

  if (card.isPending)
    return (
      <div className={styles.loading} role="status" aria-label="Loading commander">
        <Spinner />
      </div>
    );
  if (card.isError) return <EmptyState icon="alert" title="Can't open this card" text={userMessage(card.error)} primary={{ label: "Try again", onPress: () => card.refetch() }} />;
  const c: Card = card.data;
  const short = splitName(c).title;

  const create = async (color: DeckColor) => {
    setBusy(true);
    let id = 0;
    const ok = await save(async () => {
      id = await createDeck({ name: short, color, commander: { printingId: c.id, oracleId: c.oracleId } });
    });
    setBusy(false);
    if (!ok) return;
    await refreshDecks();
    setWay(null);
    if (way === "import") {
      setDraft({ target: "deck", deck: { id, name: short }, source: "paste", text: "", file: undefined });
      navigate(`/import?deck=${id}`, { replace: true });
    } else navigate(`/deck/${id}`, { replace: true });
  };

  return (
    <>
      <PageHeader title="New deck" subtitle="Step 2 of 3 · How do you want to start?" />
      <section className={styles.section}>
        <div className={styles.head}>
          <h2 className="t-subtitle-m">Commander</h2>
          <span className={`${styles.muted} t-body-s`}>
            {short} · {colorNames(c.colors)}
          </span>
        </div>
        <CardRow image={c.image?.small ?? null} name={c.name} manaCost={c.manaCost} typeLine={c.typeLine} detail={c.canBeCommander ? undefined : "Not a commander: pick a legendary creature"} />
      </section>
      {/* shortcut: "Build from your collection" (Suggested) comes with card roles in 7c. */}
      <div className={styles.ways}>
        <button type="button" className={styles.way} onClick={() => setWay("import")}>
          <span className="t-title-s">Import a list</span>
          <span className={`${styles.muted} t-body-s`}>Paste a decklist exported from Moxfield, Archidekt or MTGGoldfish.</span>
        </button>
        <button type="button" className={styles.way} onClick={() => setWay("empty")}>
          <span className="t-title-s">Start empty</span>
          <span className={`${styles.muted} t-body-s`}>Just the commander. You add the cards in Edit deck.</span>
        </button>
      </div>
      <BoxColorSheet
        open={way !== null}
        onClose={() => setWay(null)}
        initial={suggestedColor(c.colors)}
        subtitle={`Suggested from ${short}’s colors`}
        media={c.image && <img className={styles.thumb} src={c.image.small} alt="" />}
        action="Continue"
        busy={busy}
        onPick={(color) => void create(color)}
      />
    </>
  );
}
