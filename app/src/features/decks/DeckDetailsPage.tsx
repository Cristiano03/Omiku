import { useState, type CSSProperties } from "react";
import { useNavigate, useParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { SearchField } from "../../components/ui/SearchField";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { userMessage } from "../../services/errors";
import { readPlan, readTags, updateDeck, writePlan, writeTags, type Deck, type DeckColor, type GamePlan } from "../../services/omiku/decks";
import { save } from "../collection/data";
import { BracketSheet } from "./BracketSheet";
import { Swatches } from "./BoxColorSheet";
import { refreshDecks, useDeck, useGameChangers } from "./data";
import { estimateBracket } from "./deckStats";
import styles from "./DeckDetails.module.css";

// Suggested playstyles; the player can add their own with "+ Tag".
const STYLES = ["Aggro", "Midrange", "Control", "Combo", "Tempo", "Tribal", "Tokens", "Voltron", "Spellslinger", "Aristocrats", "Reanimator", "Group hug", "Stax", "Lands"];
const PHASES = [
  ["early", "Early"],
  ["mid", "Mid"],
  ["close", "Close"],
] as const;

type Draft = { name: string; description: string; color: DeckColor; tags: string[]; plan: GamePlan; bracket: number | null };
type Editing =
  | { kind: "name" | "description" | "tag" }
  | { kind: "phase"; phase: "early" | "mid" | "close" }
  | { kind: "win"; index: number }
  | { kind: "keys" }
  | { kind: "bracket" }
  | null;

/** Deck details (/deck/:id/details): name, description, box colour, playstyle, game plan, declared bracket. One Save. */
export function DeckDetailsPage() {
  const id = Number(useParams().id);
  const deck = useDeck(id);
  return (
    <Screen utility>
      <DetailHeader parent={`/deck/${id}`} />
      {deck.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading deck">
          <Spinner />
        </div>
      ) : deck.isError ? (
        <EmptyState icon="alert" title="Can't open this deck" text={userMessage(deck.error)} primary={{ label: "Try again", onPress: () => deck.refetch() }} />
      ) : (
        <Details deck={deck.data} />
      )}
    </Screen>
  );
}

function Details({ deck }: { deck: Deck }) {
  const navigate = useNavigate();
  const [d, setD] = useState<Draft>(() => ({
    name: deck.name,
    description: deck.description ?? "",
    color: deck.color,
    tags: readTags(deck.playstyle),
    plan: readPlan(deck.gamePlan),
    bracket: deck.bracket,
  }));
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const gameChangers = useGameChangers();
  const estimate = gameChangers.data ? estimateBracket(deck.rows, gameChangers.data) : null;
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const setPlan = (patch: Partial<GamePlan>) => setD((x) => ({ ...x, plan: { ...x.plan, ...patch } }));
  const commander = deck.rows.find((r) => r.commander);
  const close = () => setEditing(null);
  const plan = writePlan(d.plan);

  const submit = async () => {
    if (!d.name.trim()) return toast({ label: "Give the deck a name.", icon: "alert" });
    if ((plan?.length ?? 0) > 4000) return toast({ label: "The game plan is too long. Shorten a few lines.", icon: "alert" });
    setBusy(true);
    const ok = await save(() =>
      updateDeck(deck.id, {
        name: d.name.trim().slice(0, 120),
        description: d.description.trim() || null,
        box_color: d.color,
        playstyle: writeTags(d.tags),
        game_plan: plan,
        bracket: d.bracket,
      }),
    );
    if (ok) await refreshDecks();
    setBusy(false);
    if (!ok) return;
    toast({ label: "Deck saved" });
    navigate(-1);
  };

  const declared = d.bracket ? (estimate && d.bracket === estimate.bracket ? `Same as estimate · ${d.bracket}` : `Bracket ${d.bracket}`) : "Not declared";
  const tagList = [...d.tags, ...STYLES.filter((t) => !d.tags.includes(t))];

  return (
    <>
      <div className={styles.page}>
        <PageHeader title="Deck details" />
        <div className={styles.group}>
          <FieldRow label="Name" value={d.name} onPress={() => setEditing({ kind: "name" })} />
          <FieldRow label="Description" value={d.description || "Add"} onPress={() => setEditing({ kind: "description" })} />
          {commander && <FieldRow label="Commander" value={commander.name} onPress={() => commander.printingId && navigate(`/card/${commander.printingId}`)} />}
        </div>

        <section className={styles.section}>
          <h2 className="t-subtitle-m">Box color</h2>
          <span style={{ "--swatch-gap": "var(--bg-app)" } as CSSProperties}>
            <Swatches value={d.color} onChange={(color) => set({ color })} />
          </span>
        </section>

        <section className={styles.section}>
          <h2 className="t-subtitle-m">Playstyle</h2>
          <div className={styles.chips}>
            {tagList.map((t) => (
              <Chip key={t} label={t} selected={d.tags.includes(t)} onToggle={() => set({ tags: d.tags.includes(t) ? d.tags.filter((x) => x !== t) : [...d.tags, t] })} />
            ))}
            <Chip label="+ Tag" selected={false} onToggle={() => setEditing({ kind: "tag" })} />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className="t-subtitle-m">Game plan</h2>
          <p className={`${styles.muted} t-caption`}>Shown first in Insights. Help other players understand how this deck wins.</p>
          <h3 className={`${styles.muted} t-body-s`}>Difficulty</h3>
          <SegmentedControl
            label="Difficulty"
            options={[
              { label: "Beginner", value: "beginner" },
              { label: "Intermediate", value: "intermediate" },
              { label: "Complex", value: "complex" },
            ]}
            value={d.plan.difficulty ?? ("" as "beginner")}
            onChange={(difficulty) => setPlan({ difficulty })}
          />
          <h3 className={`${styles.muted} t-body-s`}>How it plays</h3>
          <div className={styles.group}>
            {PHASES.map(([k, label]) => (
              <FieldRow key={k} label={label} value={d.plan[k] || "Add"} onPress={() => setEditing({ kind: "phase", phase: k })} />
            ))}
          </div>
          <h3 className={`${styles.muted} t-body-s`}>Win conditions</h3>
          {d.plan.wins.map((w, i) => (
            <div key={i} className={styles.win}>
              <div className={styles.winHead}>
                <span className="t-subtitle-m">{w.name}</span>
                <button type="button" className={`${styles.link} t-body-s`} onClick={() => setEditing({ kind: "win", index: i })}>
                  Edit
                </button>
              </div>
              {w.cards.length > 0 && (
                <div className={styles.chips}>
                  {w.cards.map((c) => (
                    <span key={c} className={`${styles.tag} t-caption`}>
                      {c}
                    </span>
                  ))}
                </div>
              )}
              {w.text && <p className={`${styles.muted} t-body-s`}>{w.text}</p>}
            </div>
          ))}
          <div className={styles.group}>
            <FieldRow label="+ Add win condition" onPress={() => setEditing({ kind: "win", index: d.plan.wins.length })} />
          </div>
          <h3 className={`${styles.muted} t-body-s`}>Key cards</h3>
          <div className={styles.chips}>
            {d.plan.keys.map((c) => (
              <span key={c} className={`${styles.tag} t-caption`}>
                {c}
              </span>
            ))}
            <Chip label={d.plan.keys.length ? "Edit cards" : "+ Add card"} selected={false} onToggle={() => setEditing({ kind: "keys" })} />
          </div>
        </section>

        <section className={styles.section}>
          <h2 className="t-subtitle-m">Bracket</h2>
          <div className={styles.group}>
            <FieldRow label="Declared bracket" value={declared} onPress={() => setEditing({ kind: "bracket" })} />
          </div>
        </section>
      </div>
      <ActionBar primary={{ label: "Save", state: busy ? "loading" : "default", onPress: submit }} />

      <TextSheet
        open={editing?.kind === "name"}
        onClose={close}
        title="Name"
        value={d.name}
        max={120}
        onSave={(name) => (set({ name }), close())}
      />
      <TextSheet
        open={editing?.kind === "description"}
        onClose={close}
        title="Description"
        value={d.description}
        multiline
        max={500}
        onSave={(description) => (set({ description }), close())}
      />
      <TextSheet
        open={editing?.kind === "tag"}
        onClose={close}
        title="New tag"
        value=""
        max={30}
        onSave={(t) => (t.trim() && !d.tags.includes(t.trim()) && set({ tags: [...d.tags, t.trim()] }), close())}
      />
      {editing?.kind === "phase" && (
        <TextSheet
          open
          onClose={close}
          title={PHASES.find(([k]) => k === editing.phase)![1]}
          value={d.plan[editing.phase]}
          multiline
          max={300}
          onSave={(text) => (setPlan({ [editing.phase]: text.trim() }), close())}
        />
      )}
      {editing?.kind === "win" && (
        <WinSheet
          deck={deck}
          win={d.plan.wins[editing.index]}
          onClose={close}
          onSave={(w) => {
            const wins = [...d.plan.wins];
            if (w) wins[editing.index] = w;
            else wins.splice(editing.index, 1);
            setPlan({ wins });
            close();
          }}
        />
      )}
      {editing?.kind === "keys" && (
        <CardsSheet title="Key cards" deck={deck} picked={d.plan.keys} onClose={close} onSave={(keys) => (setPlan({ keys }), close())} />
      )}
      {estimate && (
        <BracketSheet
          open={editing?.kind === "bracket"}
          onClose={close}
          estimate={estimate}
          declared={d.bracket}
          onSave={(bracket) => (set({ bracket }), close())}
        />
      )}
    </>
  );
}

/** One text value in a sheet (Name, Description, a phase of the game plan). */
export function TextSheet(p: { open: boolean; onClose: () => void; title: string; value: string; max: number; multiline?: boolean; action?: string; onSave: (v: string) => void }) {
  return (
    <Sheet open={p.open} onClose={p.onClose} closeButton title={p.title}>
      {/* Remounted on open, so it starts from the current value. */}
      {p.open && <TextForm {...p} />}
    </Sheet>
  );
}

function TextForm({ title, value, max, multiline, action = "Done", onSave }: { title: string; value: string; max: number; multiline?: boolean; action?: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text.slice(0, max));
      }}
    >
      {multiline ? (
        <textarea className={`${styles.area} t-body-m`} aria-label={title} value={text} maxLength={max} onChange={(e) => setText(e.target.value)} />
      ) : (
        <TextField label={title} value={text} onChange={(v) => setText(v.slice(0, max))} />
      )}
      <Button type="submit">{action}</Button>
    </form>
  );
}

/** ⧉ Win condition: name, cards from the deck, how it wins. Remove when it was already there. */
function WinSheet({ deck, win, onClose, onSave }: { deck: Deck; win?: GamePlan["wins"][number]; onClose: () => void; onSave: (w: GamePlan["wins"][number] | null) => void }) {
  const [name, setName] = useState(win?.name ?? "");
  const [text, setText] = useState(win?.text ?? "");
  const [cards, setCards] = useState(win?.cards ?? []);
  const [picking, setPicking] = useState(false);
  if (picking) return <CardsSheet title="Cards" deck={deck} picked={cards} onClose={() => setPicking(false)} onSave={(c) => (setCards(c), setPicking(false))} />;
  return (
    <Sheet open onClose={onClose} closeButton title={win ? "Edit win condition" : "Add win condition"}>
      <div className={styles.form}>
        <TextField label="Name" value={name} placeholder="Reveal drain" onChange={(v) => setName(v.slice(0, 40))} />
        <div className={styles.chips}>
          {cards.map((c) => (
            <span key={c} className={`${styles.tag} t-caption`}>
              {c}
            </span>
          ))}
          <Chip label={cards.length ? "Change cards" : "+ Add card"} selected={false} onToggle={() => setPicking(true)} />
        </div>
        <textarea className={`${styles.area} t-body-m`} aria-label="How it wins" placeholder="How it wins" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} />
        <div className={styles.footer}>
          {win && (
            <Button variant="danger" icon="trash" onPress={() => onSave(null)}>
              Remove
            </Button>
          )}
          <Button state={name.trim() ? "default" : "disabled"} onPress={() => onSave({ name: name.trim(), text: text.trim(), cards })}>
            Done
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

/** Pick cards of this deck (key cards, win condition cards). Up to 6. */
function CardsSheet({ title, deck, picked, onClose, onSave }: { title: string; deck: Deck; picked: string[]; onClose: () => void; onSave: (names: string[]) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(picked);
  const names = [...new Set(deck.rows.filter((r) => !/Basic Land/.test(r.typeLine)).map((r) => r.name))].sort();
  const shown = names.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40);
  const toggle = (n: string) => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : s.length < 6 ? [...s, n] : s));
  return (
    <Sheet open onClose={onClose} closeButton title={title} subtitle={`${sel.length} of 6 picked`}>
      <div className={styles.form}>
        <SearchField value={q} onChange={setQ} placeholder="Search this deck" />
        <div className={styles.chips}>
          {shown.map((n) => (
            <Chip key={n} label={n} selected={sel.includes(n)} onToggle={() => toggle(n)} />
          ))}
        </div>
        <Button onPress={() => onSave(sel)}>Done</Button>
      </div>
    </Sheet>
  );
}
