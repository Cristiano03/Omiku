import { useState, type CSSProperties } from "react";
import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { Avatar } from "../../components/ui/Avatar";
import { LinkRow } from "../../components/ui/LinkRow";
import { TextField } from "../../components/ui/TextField";
import type { DeckSummary } from "../../services/omiku/decks";
import { useAccount } from "../auth/account";
import { useDecks } from "../decks/data";
import { DeckRow } from "../decks/Rows";
import { useFriends } from "../friends/data";
import { Chip } from "../../components/ui/Chip";
import { shuffle, type Seat } from "./gameReducer";
import { commanderOfDeck, dispatch, getGame, inProgress, SEAT_COLORS, useGame } from "./store";
import styles from "./Play.module.css";

const PLAYERS = [2, 3, 4];
const LIVES = [20, 30, 40];

/** Play (/play): players, starting life, seats; Shuffle up seats everyone at random. */
export function PlaySetupPage() {
  const navigate = useNavigate();
  const game = useGame();
  const account = useAccount();
  const decks = useDecks();
  // Start from the last table (Players and life, Run it back), else 4 players at 40.
  const last = getGame();
  const [count, setCount] = useState(last?.players.length ?? 4);
  const [life, setLife] = useState(last?.startingLife ?? 40);
  const [seats, setSeats] = useState<Seat[]>(() => {
    const base: Seat[] = last?.players.map(({ name, me, userId, deckId, deckName, commander }) => ({ name, me, userId, deckId, deckName, commander })) ?? [{ name: "You", me: true }];
    const mine = base.find((s) => s.me) ?? { name: "You", me: true };
    return [mine, ...base.filter((s) => !s.me)];
  });
  const [picking, setPicking] = useState(false);
  const friends = useFriends();
  const shown = Array.from({ length: count }, (_, i) => seats[i] ?? { name: "" });
  const freeFriends = (friends.data ?? []).filter((f) => f.relation === "friend" && !shown.some((s) => s.userId === f.id));
  const setSeat = (i: number, patch: Partial<Seat>) => setSeats(shown.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const myDeck = (d: DeckSummary | null) => {
    setSeat(0, d ? { deckId: d.id, deckName: d.name, commander: commanderOfDeck(d) } : { deckId: undefined, deckName: undefined, commander: undefined });
    setPicking(false);
  };

  const shuffleUp = () => {
    const named = shown.map((s, i) => ({ ...s, name: s.name.trim() || `Player ${i + 1}` }));
    dispatch({ type: "NEW_GAME", seats: shuffle(named), startingLife: life });
    navigate("/play/table");
  };

  return (
    <>
      <Screen>
        <DetailHeader parent="/" />
        <div className={styles.page}>
          <PageHeader title="Play" />
          {inProgress(game) && game!.startedAt && (
            <LinkRow icon="dice" title="Resume game" subtitle={`${game!.players.length} players · started ${new Date(game!.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`} href="/play/game" />
          )}
          <div className={styles.tiles}>
            <SetupTile label="Players" options={PLAYERS} value={count} onChange={setCount} />
            <SetupTile label="Starting life" options={LIVES} value={life} onChange={setLife} />
          </div>
          {/* shortcut: Music and Sounds tiles come with the audio files (features/audio). */}
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>Seats</h2>
            {shown.map((s, i) =>
              i === 0 ? (
                <button
                  key={i}
                  type="button"
                  className={styles.seat}
                  style={{ "--seat": `var(--deck-${SEAT_COLORS[0]})` } as CSSProperties}
                  onClick={() => account.status === "account" && setPicking(true)}
                >
                  <Avatar name="You" />
                  <span className={styles.seatText}>
                    <span className="t-subtitle-m">You</span>
                    <span className="t-body-s">{account.status === "account" ? `${s.deckName ?? "No deck"} · tap to change` : "Pick your commander at the table"}</span>
                  </span>
                </button>
              ) : (
                <div key={i} className={styles.seatField}>
                  {s.userId ? (
                    <button
                      type="button"
                      className={styles.seat}
                      style={{ "--seat": `var(--deck-${SEAT_COLORS[i % SEAT_COLORS.length]})` } as CSSProperties}
                      onClick={() => setSeat(i, { name: "", userId: undefined, deckId: undefined, deckName: undefined, commander: undefined })}
                    >
                      <Avatar name={s.name} />
                      <span className={styles.seatText}>
                        <span className="t-subtitle-m">{s.name}</span>
                        <span className="t-body-s">Friend · tap to free the seat</span>
                      </span>
                    </button>
                  ) : (
                    <>
                      <TextField label={`Seat ${i + 1}`} value={s.name} placeholder="Pick a friend or type a name" onChange={(name) => setSeat(i, { name: name.slice(0, 24) })} />
                      {freeFriends.length > 0 && (
                        <div className={styles.friendChips}>
                          {freeFriends.slice(0, 6).map((f) => (
                            <Chip key={f.id} label={f.username ?? f.displayName} selected={false} onToggle={() => setSeat(i, { name: f.username ?? f.displayName, userId: f.id })} />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ),
            )}
            <p className={`${styles.muted} t-caption`}>Everyone picks or scans their commander at the table. Guests get their name on the QR at the end, so the game and their commander land in their app.</p>
          </section>
        </div>
      </Screen>
      <ActionBar primary={{ label: "Shuffle up", icon: "dice", onPress: shuffleUp }} />
      <Sheet open={picking} onClose={() => setPicking(false)} closeButton title="Pick a deck" subtitle="Your commander comes with it">
        <div className={styles.decks}>
          {(decks.data ?? [])
            .filter((d) => !d.archived)
            .map((d) => (
              <DeckRow key={d.id} deck={d} subtitle={d.commanders || `${d.cards}/100`} onPress={() => myDeck(d)} />
            ))}
          <LinkRow icon="close" title="No deck" subtitle="Pick a commander at the table" onPress={() => myDeck(null)} />
        </div>
      </Sheet>
    </>
  );
}

/** Setup Tile: the choice in the middle, the others above and below. Tap one to choose it. */
function SetupTile({ label, options, value, onChange }: { label: string; options: number[]; value: number; onChange: (v: number) => void }) {
  return (
    <div className={styles.tile} role="radiogroup" aria-label={label}>
      <span className={`${styles.muted} t-caption`}>{label}</span>
      <div className={styles.options}>
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={o === value} className={o === value ? `${styles.option} ${styles.chosen} t-title-xl` : `${styles.option} t-body-m`} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
