import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { PageHeader } from "../../components/layout/PageHeader";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { EmptyState } from "../../components/ui/EmptyState";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import { sendFriendRequest } from "../../services/omiku/friends";
import { claimSeat, gamePreview } from "../../services/omiku/games";
import { requireAccount } from "../auth/AccountNeeded";
import { useAccount } from "../auth/account";
import styles from "./Play.module.css";

// A guest who picks a seat signs up first; Welcome then brings them back here to tap their seat again.
const KEY = "omiku.join";
export const pendingJoin = () => {
  try {
    const p = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { game: string } | null;
    return p ? `/join/${p.game}` : null;
  } catch {
    return null;
  }
};

type Pod = { id: string; username: string | null; display_name: string }[];

/** Join (/join/:gameId): from the recap QR, even without the app. Pick your seat, keep the game, add your pod. */
export function JoinPage() {
  const { gameId = "" } = useParams();
  const navigate = useNavigate();
  const account = useAccount();
  const signedIn = account.status === "account";
  const game = useQuery({ queryKey: ["join", gameId, signedIn], queryFn: () => gamePreview(gameId), enabled: account.status !== "loading" });
  const [busy, setBusy] = useState(false);
  const [pod, setPod] = useState<Pod | null>(null);
  const [adding, setAdding] = useState<Set<string>>(new Set());

  const claim = async (seat: number) => {
    setBusy(true);
    try {
      const others = await claimSeat(gameId, seat);
      sessionStorage.removeItem(KEY);
      setPod(others);
      setAdding(new Set(others.map((o) => o.id)));
      await game.refetch();
    } catch (e) {
      sessionStorage.removeItem(KEY);
      toast({ label: userMessage(e), icon: "alert" });
    } finally {
      setBusy(false);
    }
  };
  const pick = (seat: number) => {
    sessionStorage.setItem(KEY, JSON.stringify({ game: gameId, seat }));
    requireAccount(() => void claim(seat));
  };

  if (game.isPending)
    return (
      <Screen>
        <div className={styles.loading} role="status" aria-label="Loading game">
          <Spinner />
        </div>
      </Screen>
    );
  if (game.isError || !game.data)
    return (
      <Screen>
        <EmptyState
          icon="dice"
          title="This game can't be joined"
          text={game.isError ? userMessage(game.error) : "Games stay open for 7 days after they're played."}
          primary={{ label: "Open Omiku", onPress: () => navigate("/", { replace: true }) }}
        />
      </Screen>
    );

  const g = game.data;
  const winner = g.seats.find((s) => s.seat === g.winnerSeat);
  const when = new Date(g.playedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  if (pod)
    return (
      <>
        <Screen>
          <div className={styles.page}>
            <PageHeader title="Add your pod" subtitle="Stay in touch with the people you just played with." />
            {pod.length ? (
              <div className={styles.friendChips}>
                {pod.map((o) => (
                  <Chip
                    key={o.id}
                    label={o.username ?? o.display_name}
                    selected={adding.has(o.id)}
                    onToggle={() => setAdding((a) => (a.has(o.id) ? new Set([...a].filter((x) => x !== o.id)) : new Set([...a, o.id])))}
                  />
                ))}
              </div>
            ) : (
              <p className={`${styles.muted} t-body-s`}>Nobody else has kept this game yet. You can add them later from Friends.</p>
            )}
            <p className={`${styles.muted} t-caption`}>They'll see your decks and you'll see theirs. You can change it anytime.</p>
            <Button variant="secondary" onPress={() => navigate("/", { replace: true })}>
              Skip for now
            </Button>
          </div>
        </Screen>
        {adding.size > 0 && (
          <ActionBar
            primary={{
              label: `Add ${adding.size} ${adding.size === 1 ? "friend" : "friends"}`,
              state: busy ? "loading" : "default",
              onPress: async () => {
                setBusy(true);
                // Players who don't accept requests are skipped quietly.
                await Promise.allSettled([...adding].map((id) => sendFriendRequest(id)));
                setBusy(false);
                toast({ label: "Friend requests sent", icon: "people" });
                navigate("/", { replace: true });
              },
            }}
          />
        )}
      </>
    );

  const mine = g.seats.find((s) => s.mine);
  return (
    <Screen>
      <div className={styles.page}>
        <PageHeader title="GG, game saved" subtitle={[when, winner && `${winner.name} won`, `${g.players} players`].filter(Boolean).join(" · ")} />
        <section className={styles.section}>
          <h2 className={`${styles.muted} t-body-s`}>{mine ? "Your seat" : "Which seat were you?"}</h2>
          {g.seats.map((s) => (
            <button key={s.seat} type="button" className={styles.joinSeat} disabled={busy || s.claimed || !!mine} aria-pressed={s.mine} onClick={() => pick(s.seat)}>
              <Avatar name={s.name} />
              <span className={styles.seatText}>
                <span className="t-subtitle-m">{s.name}</span>
                <span className="t-body-s">
                  {[s.commander, s.mine ? "You" : s.claimed && `Taken${s.username ? ` · saved by ${s.username}` : ""}`].filter(Boolean).join(" · ")}
                </span>
              </span>
            </button>
          ))}
          <p className={`${styles.muted} t-caption`}>
            {mine ? "This game is in your profile." : "Tap your name. Your commander and the game come with you."}
          </p>
        </section>
        {mine && <Button onPress={() => navigate("/", { replace: true })}>Open Omiku</Button>}
      </div>
    </Screen>
  );
}
