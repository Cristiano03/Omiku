import { useState, type CSSProperties } from "react";
import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { ManaFilter } from "../../components/mana/ManaFilter";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { userMessage } from "../../services/errors";
import type { CopyGroup } from "../../services/omiku/collection";
import { THEMES, USERNAME, UsernameTaken, type Profile, type Theme } from "../../services/omiku/profile";
import { useCard } from "../cards/useCard";
import { useCollection } from "../collection";
import { useDecks } from "../decks/data";
import { TextSheet } from "../decks/DeckDetailsPage";
import { colorNames } from "../decks/deckStats";
import { updateProfile, useProfile } from "./data";
import styles from "./EditProfile.module.css";

// Card colour = the player's theme; the swatch shows the colour the profile card takes (tokens: --theme-card).
const SWATCH: Record<Theme, string> = { white: "gold", blue: "blue", black: "purple", red: "red", green: "green" };
type Editing = "name" | "username" | "bio" | "colors" | "pet" | "spotlight" | null;

/** Edit profile (/me/edit): name, username, bio, colours, card colour, pet card, spotlight. One Save. */
export function EditProfilePage() {
  const profile = useProfile();
  return (
    <Screen utility>
      <DetailHeader parent="/me" />
      {profile.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading profile">
          <Spinner />
        </div>
      ) : profile.isError ? (
        <EmptyState icon="alert" title="Can't open your profile" text={userMessage(profile.error)} primary={{ label: "Try again", onPress: () => profile.refetch() }} />
      ) : (
        <Editor initial={profile.data} />
      )}
    </Screen>
  );
}

function Editor({ initial }: { initial: Profile }) {
  const navigate = useNavigate();
  const decks = useDecks();
  const [p, setP] = useState(initial);
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const pet = useCard(p.petPrintingId ?? "");
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const close = () => setEditing(null);

  const submit = async () => {
    if (!p.displayName.trim()) return toast({ label: "Add your name.", icon: "alert" });
    if (p.username && !USERNAME.test(p.username)) return toast({ label: "Usernames use 3–20 lowercase letters, numbers, dots or _.", icon: "alert" });
    setBusy(true);
    try {
      await updateProfile(p);
      toast({ label: "Profile saved" });
      navigate(-1);
    } catch (e) {
      toast({ label: e instanceof UsernameTaken ? "That username is taken. Try another." : userMessage(e), icon: "alert" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={styles.page}>
        <PageHeader title="Edit profile" />
        <div className={styles.photo}>
          <Avatar name={p.displayName || "?"} size={96} />
          {/* shortcut: profile photos need file storage; for now everyone shows their initials. */}
        </div>
        <div className={styles.group}>
          <FieldRow label="Name" value={p.displayName || "Add"} onPress={() => setEditing("name")} />
          <FieldRow label="Username" value={p.username ? `@${p.username}` : "Add"} onPress={() => setEditing("username")} />
          <FieldRow label="Bio" value={p.bio || "Add"} onPress={() => setEditing("bio")} />
          <FieldRow label="Color identity" value={p.colors.length ? colorNames(p.colors) : "Pick"} onPress={() => setEditing("colors")} />
        </div>
        <section className={styles.section}>
          <h2 className="t-subtitle-m">Card color</h2>
          <div className={styles.swatches} role="radiogroup" aria-label="Card color">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={p.cardColor === t}
                aria-label={t}
                className={styles.swatch}
                style={{ "--swatch": `var(--deck-${SWATCH[t]})` } as CSSProperties}
                onClick={() => set({ cardColor: p.cardColor === t ? null : t })}
              />
            ))}
          </div>
        </section>
        <div className={styles.group}>
          <FieldRow label="Pet card" value={pet.data?.name ?? "Pick"} onPress={() => setEditing("pet")} />
          <FieldRow label="Spotlight" value={`${p.spotlight.length} of 3`} onPress={() => setEditing("spotlight")} />
        </div>
        <p className={`${styles.muted} t-caption`}>Your pet card and up to 3 decks in the spotlight show first on your profile.</p>
      </div>
      <ActionBar primary={{ label: "Save", state: busy ? "loading" : "default", onPress: submit }} />

      <TextSheet open={editing === "name"} onClose={close} title="Name" value={p.displayName} max={40} onSave={(displayName) => (set({ displayName }), close())} />
      <TextSheet
        open={editing === "username"}
        onClose={close}
        title="Username"
        value={p.username ?? ""}
        max={20}
        onSave={(u) => (set({ username: u.trim().toLowerCase().replace(/^@/, "") || null }), close())}
      />
      <TextSheet open={editing === "bio"} onClose={close} title="Bio" value={p.bio ?? ""} max={200} multiline onSave={(bio) => (set({ bio }), close())} />
      <Sheet open={editing === "colors"} onClose={close} closeButton title="Color identity" subtitle="The colors you like to play">
        <div className={styles.form}>
          <div className={styles.mana}>
            {(["W", "U", "B", "R", "G"] as const).map((c) => (
              <ManaFilter key={c} color={c} selected={p.colors.includes(c)} onToggle={() => set({ colors: p.colors.includes(c) ? p.colors.filter((x) => x !== c) : (["W", "U", "B", "R", "G"] as const).filter((x) => x === c || p.colors.includes(x)) })} />
            ))}
          </div>
          <Button onPress={close}>Done</Button>
        </div>
      </Sheet>
      <Sheet open={editing === "spotlight"} onClose={close} closeButton title="Spotlight" subtitle="Up to 3 decks, shown first">
        <div className={styles.form}>
          <div className={styles.chips}>
            {(decks.data ?? [])
              .filter((d) => !d.archived)
              .map((d) => (
                <Chip
                  key={d.id}
                  label={d.name}
                  selected={p.spotlight.includes(d.id)}
                  onToggle={() => set({ spotlight: p.spotlight.includes(d.id) ? p.spotlight.filter((x) => x !== d.id) : p.spotlight.length < 3 ? [...p.spotlight, d.id] : p.spotlight })}
                />
              ))}
          </div>
          <Button onPress={close}>Done</Button>
        </div>
      </Sheet>
      {editing === "pet" && <PetSheet current={p} onClose={close} onPick={(petPrintingId, petNote) => (set({ petPrintingId, petNote }), close())} />}
    </>
  );
}

/** Pet card: one of your cards, with an optional note ("My first foil"). */
function PetSheet({ current, onClose, onPick }: { current: Profile; onClose: () => void; onPick: (printingId: string | null, note: string | null) => void }) {
  const collection = useCollection();
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<CopyGroup | null>(null);
  const [note, setNote] = useState(current.petNote ?? "");
  const cards = [...new Map((collection.data ?? []).filter((g) => g.name.toLowerCase().includes(q.trim().toLowerCase())).map((g) => [g.printingId, g])).values()]
    .sort((a, b) => (b.priceEur ?? 0) - (a.priceEur ?? 0))
    .slice(0, 40);
  return (
    <Sheet open onClose={onClose} closeButton title={chosen ? chosen.name : "Pet card"} subtitle={chosen ? "Shown on your profile" : "Your favorite card, shown on your profile"}>
      {chosen ? (
        <div className={styles.form}>
          <TextField label="Your note (optional)" value={note} placeholder="Why this card? e.g. My first foil." onChange={(v) => setNote(v.slice(0, 120))} />
          <Button onPress={() => onPick(chosen.printingId, note.trim() || null)}>Set as pet card</Button>
        </div>
      ) : (
        <div className={styles.form}>
          <SearchField value={q} onChange={setQ} placeholder="Filter your cards" />
          <div className={styles.cards}>
            {cards.map((g) => (
              <button key={g.printingId} type="button" className={styles.cardTile} aria-pressed={g.printingId === current.petPrintingId} onClick={() => setChosen(g)}>
                {g.image ? <img src={g.image} alt="" /> : <span className={styles.noImage} />}
                <span className="t-caption">{g.name}</span>
              </button>
            ))}
          </div>
          {current.petPrintingId && (
            <Button variant="secondary" onPress={() => onPick(null, null)}>
              No pet card
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}
