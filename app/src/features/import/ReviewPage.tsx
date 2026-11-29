import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Spinner } from "../../components/ui/Spinner";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { importToCollection, importToWishlist } from "../../services/omiku/collection";
import { importToDeck } from "../../services/omiku/decks";
import { refreshDecks } from "../decks/data";
import type { Card } from "../../services/scryfall";
import { useCollection } from "../collection";
import { save } from "../collection/data";
import { FixSheet, type Fixing } from "./FixSheet";
import { draftLines } from "./ImportPage";
import type { Line } from "./parse";
import { resolveLines, type Issue } from "./resolve";
import { clearDraft, useDraft } from "./store";
import styles from "./Review.module.css";

const ISSUE_TEXT: Record<Issue["kind"], (i: Issue) => string> = {
  guess: (i) => (i.kind === "guess" ? `Not found · did you mean ${i.card.name}?` : ""),
  choose: (i) => (i.kind === "choose" ? `${i.cards.length} cards match · pick one` : ""),
  missing: () => "Not found · find it by name",
};

/** Import · Review (/import/review): recognized cards, the ones to check, duplicates, then one tap to import. */
export function ReviewPage() {
  const navigate = useNavigate();
  const draft = useDraft();
  const lines = draftLines(draft);
  const [progress, setProgress] = useState(0);
  const result = useQuery({
    queryKey: ["import-review", draft.source, draft.text, draft.file?.name, lines.length],
    queryFn: () => resolveLines(lines, setProgress),
    enabled: lines.length > 0,
    staleTime: Infinity,
  });
  // The player's fixes: a chosen card for a line, or a different printing for a recognized one.
  const [chosen, setChosen] = useState(new Map<Line, Card>());
  const [fixing, setFixing] = useState<Fixing>(null);
  const [fixingLine, setFixingLine] = useState<Line | null>(null);
  const [duplicates, setDuplicates] = useState<"add" | "skip">("add");
  const [showAll, setShowAll] = useState(false);
  const [busy, setBusy] = useState(false);
  const collection = useCollection();

  if (!lines.length) return <Navigate to="/import" replace />;
  if (result.isPending)
    return (
      <Screen>
        <DetailHeader parent="/import" />
        <div className={styles.checking} role="status">
          <Spinner />
          <p className="t-body-m">Checking {lines.length} lines…</p>
          <div className={styles.bar}>
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
        </div>
      </Screen>
    );
  if (result.isError)
    return (
      <Screen>
        <DetailHeader parent="/import" />
        <EmptyState icon="alert" title="Can't check the list" text={userMessage(result.error)} primary={{ label: "Try again", onPress: () => result.refetch() }} />
      </Screen>
    );

  const toCheck = result.data.issues.filter((i) => !chosen.has(i.line));
  const recognized = [
    ...result.data.ok.map((r) => ({ line: r.line, card: chosen.get(r.line) ?? r.card })),
    ...result.data.issues.filter((i) => chosen.has(i.line)).map((i) => ({ line: i.line, card: chosen.get(i.line)! })),
  ];
  const owned = new Set((collection.data ?? []).map((g) => g.name));
  const dupes = draft.target === "collection" ? recognized.filter((r) => owned.has(r.card.name)) : [];
  const toImport = duplicates === "skip" ? recognized.filter((r) => !owned.has(r.card.name)) : recognized;
  const copies = toImport.reduce((n, r) => n + r.line.qty, 0);
  const value = toImport.reduce((n, r) => n + (r.card.priceEur ?? 0) * r.line.qty, 0);
  const deck = draft.target === "deck" ? draft.deck : undefined;
  const where = deck ? deck.name : draft.target === "collection" ? "Collection" : "Wishlist";

  const commit = async () => {
    setBusy(true);
    const rows = toImport.map((r) => ({
      printingId: r.card.id,
      oracleId: r.card.oracleId,
      qty: r.line.qty,
      finish: r.card.finishes.includes(r.line.finish) ? r.line.finish : r.card.finishes.includes("nonfoil") ? ("nonfoil" as const) : ("foil" as const),
      condition: r.line.condition ?? ("NM" as const),
    }));
    const ok = await save(() =>
      deck
        ? importToDeck(
            deck.id,
            toImport.map((r) => ({ printingId: r.card.id, qty: r.line.qty, commander: !!r.line.commander, exact: !!(r.line.scryfallId || (r.line.set && r.line.number)) || chosen.has(r.line) })),
          )
        : draft.target === "collection"
          ? importToCollection(rows)
          : importToWishlist(rows),
    );
    setBusy(false);
    if (!ok) return;
    clearDraft();
    if (deck) {
      await refreshDecks();
      toast({ label: `${copies} ${copies === 1 ? "card" : "cards"} added to ${deck.name}`, icon: "deck-box" });
      navigate(`/deck/${deck.id}`, { replace: true });
      return;
    }
    toast({ label: `${copies} ${copies === 1 ? "card" : "cards"} added to your ${where.toLowerCase()}`, icon: draft.target === "collection" ? "check" : "star" });
    navigate(draft.target === "collection" ? "/collection" : "/collection/wishlist", { replace: true });
  };

  return (
    <>
      <Screen>
        <DetailHeader parent="/import" />
        <div className={styles.page}>
          <PageHeader title="Review import" />
          <div className={styles.summary}>
            <span className="t-title-s">{recognized.length} recognized</span>
            <span className={`${styles.muted} t-body-s`}>
              {[toCheck.length && `${toCheck.length} to check`, formatPrice(value), deck ? `into ${where}` : `adding to ${where}`].filter(Boolean).join(" · ")}
            </span>
          </div>

          {toCheck.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>To check · {toCheck.length}</h2>
              <div className={styles.list}>
                {toCheck.map((i, n) => (
                  <button
                    key={n}
                    type="button"
                    className={styles.issue}
                    onClick={() => {
                      setFixingLine(i.line);
                      setFixing({ issue: i });
                    }}
                  >
                    <Icon name="alert" className={styles.alert} />
                    <span className={styles.text}>
                      <span className="t-body-m">“{i.line.name}”</span>
                      <span className={`${styles.muted} t-caption`}>{ISSUE_TEXT[i.kind](i)}</span>
                    </span>
                    <span className="t-body-s">{i.kind === "guess" ? "Fix" : i.kind === "choose" ? "Choose" : "Find"}</span>
                  </button>
                ))}
              </div>
              <p className={`${styles.muted} t-caption`}>Cards left to check are skipped. You can add them later.</p>
            </section>
          )}

          {dupes.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>Already in your collection · {dupes.length}</h2>
              <SegmentedControl
                label="Cards you already have"
                options={[
                  { label: "Add as extra copies", value: "add" },
                  { label: "Skip them", value: "skip" },
                ]}
                value={duplicates}
                onChange={setDuplicates}
              />
            </section>
          )}

          {recognized.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>Recognized · {recognized.length}</h2>
              <div className={styles.list}>
                {(showAll ? recognized : recognized.slice(0, 4)).map((r, n) => (
                  <button
                    key={n}
                    type="button"
                    className={`${styles.row} t-body-m`}
                    onClick={() => {
                      setFixingLine(r.line);
                      setFixing({ printingOf: r.card });
                    }}
                  >
                    <span className={styles.name}>
                      {r.line.qty} × {r.card.name}
                    </span>
                    <span className={styles.where}>{/^Basic Land/.test(r.card.typeLine) ? "Basic" : `${r.card.set.toUpperCase()} · ${formatPrice(r.card.priceEur)}`}</span>
                    <Icon name="chevron" className={styles.chevron} />
                  </button>
                ))}
                {!showAll && recognized.length > 4 && (
                  <button type="button" className={`${styles.row} ${styles.more} t-body-m`} onClick={() => setShowAll(true)}>
                    Show all {recognized.length}
                    <Icon name="chevron" className={styles.chevron} />
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </Screen>
      <ActionBar
        primary={{
          label: deck ? `Add ${copies} ${copies === 1 ? "card" : "cards"} to the deck` : `Import ${copies} ${copies === 1 ? "card" : "cards"}`,
          state: busy ? "loading" : copies ? "default" : "disabled",
          onPress: commit,
        }}
      />
      <FixSheet
        fixing={fixing}
        onClose={() => setFixing(null)}
        onPick={(card) => {
          if (fixingLine) setChosen(new Map(chosen).set(fixingLine, card));
          setFixing(null);
        }}
      />
    </>
  );
}
