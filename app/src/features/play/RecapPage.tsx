import type { CSSProperties } from "react";
import { Navigate, useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { Icon } from "../../components/icons/Icon";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { winner } from "./gameReducer";
import { clearGame, dispatch, SEAT_COLORS, shortName, useGame } from "./store";
import styles from "./Play.module.css";

/** Play · Recap (/play/recap): who won, how long, the table. Done closes the game. */
export function RecapPage() {
  const navigate = useNavigate();
  const game = useGame();
  if (!game) return <Navigate to="/" replace />;
  if (game.phase !== "over") return <Navigate to="/play/game" replace />;
  const won = winner(game);
  const minutes = Math.max(1, Math.round(((game.endedAt ?? 0) - (game.startedAt ?? game.endedAt ?? 0)) / 60_000));
  const title = won === null ? "GG, well played" : game.players[won].me ? "GG, you take it" : `GG, ${game.players[won].name} takes it`;

  return (
    <>
      <Screen>
        <DetailHeader parent="/" />
        <div className={styles.page}>
          <PageHeader title={title} subtitle={`${minutes} min · ${game.players.length} players`} />
          {/* shortcut: "Save this game" (QR for every player) needs games on the server; it comes with Friends (step 11). */}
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
