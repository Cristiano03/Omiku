import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { Icon } from "../../components/icons/Icon";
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
import { friendsSince, useFriends } from "../friends/data";
import { shuffle, type Seat } from "./gameReducer";
import { commanderOfDeck, dispatch, getGame, inProgress, SEAT_COLORS, useGame } from "./store";
import styles from "./Play.module.css";

const PLAYERS = [2, 3, 4];
const LIVES = [20, 30, 40];
const NOBODY: Seat = { name: "", userId: undefined, deckId: undefined, deckName: undefined, commander: undefined };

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
  // The free seat being filled: the one tapped, else the first one without a name.
  const [open, setOpen] = useState<number | null>(null);
  const openSeat = open ?? shown.findIndex((s, i) => i > 0 && !s.name);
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
              ) : i !== openSeat && s.name ? (
                <button
                  key={i}
                  type="button"
                  className={styles.seat}
                  style={{ "--seat": `var(--deck-${SEAT_COLORS[i % SEAT_COLORS.length]})` } as CSSProperties}
                  onClick={() => setOpen(i)}
                >
                  <Avatar name={s.name} />
                  <span className={styles.seatText}>
                    <span className="t-subtitle-m">{s.name}</span>
                    <span className="t-body-s">{s.userId ? "Friend" : "Guest"} · tap to change</span>
                  </span>
                </button>
              ) : (
                <div key={i} className={styles.free}>
                  <button type="button" className={styles.pick} aria-expanded={i === openSeat} onClick={() => setOpen(open === i ? null : i)}>
                    <Icon name="user" />
                    <span className={styles.seatText}>
                      <span className="t-subtitle-m">{s.userId ? s.name : `Seat ${i + 1}`}</span>
                      <span className="t-body-s">{s.userId ? "Pick someone else, or tap to keep" : "Pick a friend or type a name"}</span>
                    </span>
                    <Icon name="chevron-down" />
                  </button>
                  {i === openSeat && (
                    <>
                      {freeFriends.slice(0, 6).map((f) => (
                        <button key={f.id} type="button" className={styles.pick} onClick={() => (setSeat(i, { ...NOBODY, name: f.username ?? f.displayName, userId: f.id }), setOpen(null))}>
                          <Avatar name={f.username ?? f.displayName} />
                          <span className={styles.seatText}>
                            <span className="t-subtitle-m">{f.username ?? f.displayName}</span>
                            {f.since && <span className="t-body-s">{friendsSince(f.since)}</span>}
                          </span>
                        </button>
                      ))}
                      {s.userId && (
                        <button type="button" className={styles.pick} onClick={() => (setSeat(i, NOBODY), setOpen(null))}>
                          <Icon name="close" />
                          <span className="t-subtitle-m">Free the seat</span>
                        </button>
                      )}
                      <form className={styles.guest} onSubmit={(e) => (e.preventDefault(), setOpen(null))}>
                        <TextField label="Not on Omiku?" value={s.userId ? "" : s.name} placeholder="Type their name" onChange={(name) => (setOpen(i), setSeat(i, { ...(s.userId && NOBODY), name: name.slice(0, 24) }))} />
                      </form>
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

/** Setup Tile: a wheel with the choice in the middle, the ones before and after above and below. Tap one or use the arrows. */
function SetupTile({ label, options, value, onChange }: { label: string; options: number[]; value: number; onChange: (v: number) => void }) {
  const chosen = options.indexOf(value);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = chosen + ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key] ?? 0);
    if (next === chosen || !(next in options)) return;
    e.preventDefault();
    onChange(options[next]);
    (e.currentTarget.children[next] as HTMLElement).focus({ preventScroll: true });
  };
  return (
    <div className={styles.tile}>
      <span className={`${styles.muted} t-caption`}>{label}</span>
      <div className={styles.wheel}>
        <div className={styles.options} role="radiogroup" tabIndex={-1} aria-label={label} style={{ "--chosen": chosen } as CSSProperties} onKeyDown={onKeyDown}>
          {options.map((o, i) => (
            <button key={o} type="button" role="radio" aria-checked={i === chosen} tabIndex={i === chosen ? 0 : -1} className={i === chosen ? `${styles.option} ${styles.chosen} t-number` : `${styles.option} t-body-m`} onClick={() => onChange(o)}>
              {o}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
