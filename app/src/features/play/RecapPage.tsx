import { useState, type CSSProperties } from "react";
import { Navigate, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { Icon } from "../../components/icons/Icon";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { QrCode } from "../../components/ui/QrCode";
import { toast } from "../../components/feedback/Toast";
import { userMessage } from "../../services/errors";
import { saveGame } from "../../services/omiku/games";
import { requireAccount } from "../auth/AccountNeeded";
import { accountId } from "../auth/account";
import { winner } from "./gameReducer";
import { TableSwaps, useTableSwaps } from "./TableSwaps";
import { clearGame, dispatch, SEAT_COLORS, shortName, useGame } from "./store";
import styles from "./Play.module.css";

/** Play · Recap (/play/recap): who won, how long, the table. Done closes the game. */
export function RecapPage() {
  const navigate = useNavigate();
  const game = useGame();
  const [saving, setSaving] = useState(false);
  const swaps = useTableSwaps(game?.players ?? []);
  if (!game) return <Navigate to="/" replace />;
  if (game.phase !== "over") return <Navigate to="/play/game" replace />;
  const won = winner(game);
  const minutes = Math.max(1, Math.round(((game.endedAt ?? 0) - (game.startedAt ?? game.endedAt ?? 0)) / 60_000));
  const save = async () => {
    setSaving(true);
    try {
      const me = accountId();
      const id = await saveGame({
        playedAt: new Date(game.startedAt ?? game.endedAt ?? 0).toISOString(),
        minutes,
        winnerSeat: won,
        seats: game.players.map((p) => ({
          name: p.name,
          userId: p.me ? (me ?? undefined) : p.userId,
          commanderName: p.commander?.name,
          commanderPrinting: p.commander?.printingId,
          commanderArt: p.commander?.art,
          life: p.life,
        })),
      });
      dispatch({ type: "SAVED", id });
    } catch (e) {
      toast({ label: userMessage(e), icon: "alert" });
    } finally {
      setSaving(false);
    }
  };
  const title = won === null ? "GG, well played" : game.players[won].me ? "GG, you take it" : `GG, ${game.players[won].name} takes it`;

  return (
    <>
      <Screen>
        <DetailHeader parent="/" />
        <div className={styles.page}>
          <PageHeader title={title} subtitle={`${minutes} min · ${game.players.length} players`} />
          <section className={styles.saveCard}>
            {game.savedId ? (
              <>
                <QrCode value={`${window.location.origin}/join/${game.savedId}`} label="QR code to keep this game" />
                <span className="t-subtitle-m">Game saved</span>
                <span className={`${styles.muted} t-body-s`}>Players scan it to keep the game and their commander. No app needed to open it.</span>
              </>
            ) : (
              <>
                <span className="t-subtitle-m">Save this game</span>
                <span className={`${styles.muted} t-body-s`}>You get a QR: players scan it to keep the game and their commander.</span>
                <Button state={saving ? "loading" : "default"} onPress={() => requireAccount(() => void save())}>
                  Save this game
                </Button>
              </>
            )}
          </section>
          {swaps.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>Before you leave</h2>
              <TableSwaps swaps={swaps} />
            </section>
          )}
          <Button
            variant="secondary"
            icon="dice"
            onPress={() => {
              dispatch({ type: "RESTARTED" });
              navigate("/play/table", { replace: true });
            }}
          >
            Run it back
          </Button>
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>The table</h2>
            {game.players.map((p, i) => (
              <div key={i} className={styles.seat} style={{ "--seat": `var(--deck-${SEAT_COLORS[i % SEAT_COLORS.length]})` } as CSSProperties}>
                <Avatar name={p.name} />
                <span className={styles.seatText}>
                  <span className="t-subtitle-m">{p.me ? "You" : p.name}</span>
                  <span className="t-body-s">
                    {[i === won && "Winner", p.commander && shortName(p.commander.name), `${p.life} life`].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {i === won && <Icon name="crown" className={styles.crown} />}
              </div>
            ))}
          </section>
        </div>
      </Screen>
      <ActionBar
        primary={{
          label: "Done",
          onPress: () => {
            clearGame();
            navigate("/", { replace: true });
          },
        }}
      />
    </>
  );
}
