import { useEffect, useRef, useState } from "react";
import { Navigate, useBlocker, useNavigate } from "react-router";
import { Icon } from "../../components/icons/Icon";
import { Sheet } from "../../components/layout/Sheet";
import { FieldRow } from "../../components/ui/FieldRow";
import { QuickAction } from "../../components/ui/Small";
import { game as gameMotion } from "../../design/motion";
import { ArtistCredits } from "../decks/ArtistCredits";
import { FindCardSheet } from "../search/FindCardSheet";
import { rollAll, type Game } from "./gameReducer";
import { GamePlayerCard, PlayerFace } from "./PlayerCard";
import { Table, TableButton } from "./Table";
import { dispatch, shortName, useGame } from "./store";
import styles from "./PlayerCard.module.css";

/** Game (/play/game): roll to start, then the table. Back never leaves: it opens the game menu (ARCHITECTURE › Navigation). */
export function GamePage() {
  const navigate = useNavigate();
  const game = useGame();
  const [menu, setMenu] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const leaving = useRef(false);
  // Back (or a swipe) is held while the menu is open; closing the menu stays in the game.
  const blocker = useBlocker(() => !leaving.current);
  const menuOpen = menu || blocker.state === "blocked";
  const closeMenu = () => {
    if (blocker.state === "blocked") blocker.reset();
    setMenu(false);
  };
  const go = (to: string) => {
    if (blocker.state === "blocked") blocker.reset();
    leaving.current = true;
    navigate(to, { replace: true });
  };

  // Goes first: the result stays 1.5 s (or a tap), then the game starts.
  const rolled = game?.phase === "roll" && game.first !== null;
  useEffect(() => {
    if (!rolled) return;
    const t = setTimeout(() => dispatch({ type: "STARTED", at: Date.now() }), gameMotion.rollHold * 1000);
    return () => clearTimeout(t);
  }, [rolled]);

  if (!game || game.phase === "over") return <Navigate to={game ? "/play/recap" : "/play"} replace />;
  if (game.phase === "table") return <Navigate to="/play/table" replace />;

  return (
    <>
      <Table
        count={game.players.length}
        center={
          <TableButton label="Game menu" onPress={() => setMenu(true)}>
            <Icon name="more" />
          </TableButton>
        }
        seat={(i) => (game.phase === "roll" ? <RollCard game={game} index={i} /> : <GamePlayerCard game={game} index={i} />)}
      />
      <Sheet open={menuOpen} onClose={closeMenu} title="Game">
        <div className={styles.sheetList}>
          <div className={styles.menuActions}>
            {/* shortcut: Look up searches by name; the live camera version (HANDOFF › Look up) comes with Scan commander. */}
            <QuickAction icon="search" label="Look up" onPress={() => (closeMenu(), setLookingUp(true))} />
            {/* shortcut: Music and Sounds come with the audio files (features/audio). */}
          </div>
          <div className={styles.menuGroup}>
            <FieldRow label="Players and life" value={`${game.players.length} · ${game.startingLife}`} onPress={() => go("/play")} />
            <FieldRow
              label="Restart"
              value="Same players"
              onPress={() => {
                dispatch({ type: "RESTARTED" });
                go("/play/table");
              }}
            />
          </div>
          <div className={styles.menuGroup}>
            <FieldRow
              label="End game"
              destructive
              onPress={() => {
                dispatch({ type: "ENDED", at: Date.now() });
                go("/play/recap");
              }}
            />
          </div>
          <ArtistCredits printingIds={game.players.map((p) => p.commander?.printingId ?? null)} />
        </div>
      </Sheet>
      <FindCardSheet
        open={lookingUp}
        onClose={() => setLookingUp(false)}
        onPick={(c) => {
          setLookingUp(false);
          leaving.current = true;
          navigate(`/card/${c.id}`); // Back on the card page returns to the game, which is saved.
        }}
      />
    </>
  );
}

/** Roll to start: tap any card to roll everyone's d20; the highest goes first. */
function RollCard({ game, index }: { game: Game; index: number }) {
  const p = game.players[index];
  const rolled = game.first !== null;
  const title = p.commander ? `${p.name} · ${shortName(p.commander.name)}` : p.name;
  return (
    <PlayerFace
      player={p}
      index={index}
      dim={rolled && game.first !== index}
      onPress={() => (rolled ? dispatch({ type: "STARTED", at: Date.now() }) : dispatch({ type: "ROLLED", rolls: rollAll(game.players.length) }))}
    >
      <span className="t-body-m">{title}</span>
      {rolled ? (
        <>
          <span className={`${styles.roll} t-title-m`}>{p.roll}</span>
          {game.first === index ? (
            <span className={`${styles.first} t-body-s`}>
              <Icon name="crown" /> Goes first
            </span>
          ) : (
            <span className={`${styles.soft} t-body-s`}>Rolled</span>
          )}
        </>
      ) : (
        <>
          <span className="t-display">{p.life}</span>
          <span className={`${styles.soft} t-body-s`}>Tap to roll</span>
        </>
      )}
    </PlayerFace>
  );
}
