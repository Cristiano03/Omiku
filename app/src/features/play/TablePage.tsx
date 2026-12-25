import { useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { Icon } from "../../components/icons/Icon";
import { Sheet } from "../../components/layout/Sheet";
import { DESKTOP, useWide } from "../../lib/useWide";
import { useAccount } from "../auth/account";
import { useDecks } from "../decks/data";
import { DeckRow } from "../decks/Rows";
import { FindCard } from "../search/FindCardSheet";
import { PlayerFace } from "./PlayerCard";
import { Button } from "../../components/ui/Button";
import { usePlayerDecks } from "../friends/data";
import { TableSwaps, useTableSwaps } from "./TableSwaps";
import { Table, TableButton } from "./Table";
import { commanderOf, commanderOfDeck, dispatch, shortName, useGame } from "./store";
import styles from "./PlayerCard.module.css";

/** Play · Table (/play/table): each seat scans or picks its commander, then Start. */
export function TablePage() {
  const navigate = useNavigate();
  const game = useGame();
  const account = useAccount();
  const desktop = useWide(DESKTOP);
  const decks = useDecks();
  const [picking, setPicking] = useState<number | null>(null);
  const [beforeStart, setBeforeStart] = useState(false);
  const pickedUser = picking === null ? undefined : game?.players[picking]?.userId;
  const friendDecks = usePlayerDecks(pickedUser ?? "");
  const swaps = useTableSwaps(game?.players ?? []);
  if (!game) return <Navigate to="/play" replace />;
  if (game.phase !== "table") return <Navigate to="/play/game" replace />;
  const seat = picking === null ? null : game.players[picking];
  const pickDeck = picking !== null && ((game.players[picking].me && account.status === "account") || !!pickedUser);
  const deckList = pickedUser ? (friendDecks.data ?? []) : (decks.data ?? []);
  const start = () => {
    setBeforeStart(false);
    dispatch({ type: "READY", at: Date.now() });
    navigate("/play/game", { replace: true });
  };

  return (
    <>
      <Table
        count={game.players.length}
        center={
          <TableButton
            label="Start"
            onPress={() => (swaps.length ? setBeforeStart(true) : start())}
          >
            Start
          </TableButton>
        }
        seat={(i) => {
          const p = game.players[i];
          const hasDecks = (p.me && account.status === "account") || !!p.userId;
          return p.commander ? (
            <PlayerFace player={p} index={i} onPress={() => setPicking(i)}>
              <span className="t-body-m">
                {p.name} · {shortName(p.commander.name)}
              </span>
              <span className="t-display">{p.life}</span>
              <span className={`${styles.soft} t-body-s`}>Ready · tap to change</span>
            </PlayerFace>
          ) : (
            <div className={styles.empty}>
              <span className="t-body-m">{p.name}</span>
              <button type="button" className={`${styles.scan} t-body-s`} onClick={() => (desktop ? setPicking(i) : navigate(`/scan?seat=${i}`))}>
                <Icon name={desktop ? "search" : "scan"} className={styles.scanIcon} />
                {desktop ? (hasDecks ? "Pick a deck" : "Search commander") : "Scan commander"}
              </button>
              {!desktop && (
                <button type="button" className={`${styles.link} t-body-s`} onClick={() => setPicking(i)}>
                  {hasDecks ? "Or pick a deck" : "Or search it"}
                </button>
              )}
            </div>
          );
        }}
      />
      <Sheet open={beforeStart} onClose={() => setBeforeStart(false)} closeButton title="Before you start">
        <TableSwaps swaps={swaps} />
        <div className={styles.sheetList}>
          <Button onPress={start}>After the game</Button>
        </div>
      </Sheet>
      <Sheet open={picking !== null} onClose={() => setPicking(null)} closeButton title={seat ? (pickDeck ? "Pick a deck" : `Commander for ${seat.name}`) : ""}>
        {picking !== null &&
          (pickDeck ? (
            <div className={styles.sheetList}>
              {deckList
                .filter((d) => !d.archived && d.commanders)
                .map((d) => (
                  <DeckRow
                    key={d.id}
                    deck={d}
                    subtitle={d.commanders}
                    onPress={() => {
                      dispatch({ type: "SEAT_CHANGED", seat: picking, patch: { deckId: d.id, deckName: d.name, commander: commanderOfDeck(d) } });
                      setPicking(null);
                    }}
                  />
                ))}
            </div>
          ) : (
            <FindCard
              query={(text) => `${text} is:commander`}
              onPick={(c) => {
                dispatch({ type: "SEAT_CHANGED", seat: picking, patch: { commander: commanderOf(c) } });
                setPicking(null);
              }}
            />
          ))}
      </Sheet>
    </>
  );
}
