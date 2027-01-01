import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { Icon } from "../../components/icons/Icon";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { InfoRow } from "../../components/ui/InfoRow";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { MAX_LINES, parseCsvExport, parseText } from "./parse";
import { setDraft, useDraft, type Draft } from "./store";
import styles from "./Import.module.css";

const SAMPLE =
  "1 Sol Ring (C21) 263\n1 Arcane Signet\n1 Rhystic Study (JMP) 172\n4 Island\n1 Yuriko, the Tiger's Shadow (C18) 52\n1 Fierce Guardianship\n1 Ingenious Infiltrator *F*\n…";

/** Lines the draft will import (text or file). */
export function draftLines(d: Draft) {
  return d.source === "file"
    ? (d.file?.csv.lines ?? [])
    : parseText(d.text).lines;
}

/** Import · Paste / File (/import). Two sources only: no import by link at launch. */
export function ImportPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const draft = useDraft();
  const fileInput = useRef<HTMLInputElement>(null);
  // Opened from the wishlist (?to=wishlist): start there.
  const toWishlist = params.get("to") === "wishlist";
  // Into a deck only from the deck flows (?deck=): an old deck draft never leaks into a collection import.
  const forDeck = params.has("deck");
  useEffect(() => {
    if (toWishlist) setDraft({ target: "wishlist" });
    else if (!forDeck && draft.target === "deck") setDraft({ target: "collection", deck: undefined });
  }, [toWishlist, forDeck, draft.target]);
  const deck = draft.target === "deck" ? draft.deck : undefined;
  const lines = draftLines(draft);
  const cards = lines.reduce((n, l) => n + l.qty, 0);
  const tooMany = lines.length > MAX_LINES;

  const readFile = async (file: File) => {
    const csv = parseCsvExport(await file.text());
    if (csv) setDraft({ file: { name: file.name, csv } });
    // A .txt decklist works like Paste.
    else
      setDraft({ source: "paste", text: await file.text(), file: undefined });
  };

  return (
    <>
      <Screen utility>
        <DetailHeader parent={deck ? `/deck/${deck.id}` : "/collection"} />
        <div className={styles.page}>
          <PageHeader title={deck ? "Import decklist" : "Import cards"} />
          <section className={styles.group}>
            <h2 className={`${styles.label} t-body-s`}>Add to</h2>
            {deck ? (
              <div className={styles.card}>
                <InfoRow icon="deck-box" title="Deck" subtitle={deck.name} />
              </div>
            ) : (
              <SegmentedControl
                label="Add to"
                options={[
                  { label: "Collection", value: "collection" },
                  { label: "Wishlist", value: "wishlist" },
                ]}
                value={draft.target as "collection" | "wishlist"}
                onChange={(target) => setDraft({ target })}
              />
            )}
          </section>
          <section className={styles.group}>
            <h2 className={`${styles.label} t-body-s`}>From</h2>
            <SegmentedControl
              label="From"
              options={[
                { label: "Paste", value: "paste" },
                { label: "File", value: "file" },
              ]}
              value={draft.source}
              onChange={(source) => setDraft({ source })}
            />
          </section>
          {draft.source === "paste" ? (
            <>
              <textarea
                className={`${styles.paste} t-body-m`}
                value={draft.text}
                onChange={(e) => setDraft({ text: e.target.value })}
                placeholder={SAMPLE}
                aria-label="Card list"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <p className={`${styles.help} t-caption`}>
                One card per line. Set code, collector number and *F* for foil
                are optional. Moxfield, Arena and MTGO exports work as they are.
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                className={styles.drop}
                onClick={() => fileInput.current?.click()}
              >
                <Icon name="download" className={styles.dropIcon} />
                <span className="t-title-s">
                  {draft.file?.name ?? "Choose a file"}
                </span>
                <span className={`${styles.muted} t-body-s`}>
                  {draft.file
                    ? `${draft.file.csv.lines.length} rows · Choose another file`
                    : "CSV or text file"}
                </span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void readFile(f);
                  e.target.value = "";
                }}
              />
              {draft.file && (
                <div className={styles.info}>
                  <span className="t-title-s">{draft.file.csv.format} CSV</span>
                  <span className={`${styles.muted} t-body-s`}>
                    {[
                      `${draft.file.csv.matched} columns matched`,
                      ...draft.file.csv.ignored.map((c) => `${c} ignored`),
                    ].join(" · ")}
                  </span>
                </div>
              )}
              <p className={`${styles.help} t-caption`}>
                CSV from Moxfield, ManaBox, Deckbox or Archidekt. We match the
                columns for you.
              </p>
            </>
          )}
          {tooMany && (
            <p className={`${styles.warn} t-body-s`}>
              Up to {MAX_LINES} lines at a time. Split the list in two.
            </p>
          )}
        </div>
      </Screen>
      <ActionBar
        primary={{
          label: cards
            ? `Review ${cards} ${cards === 1 ? "card" : "cards"}`
            : "Review cards",
          state: cards && !tooMany ? "default" : "disabled",
          onPress: () => navigate("/import/review"),
        }}
      />
    </>
  );
}
