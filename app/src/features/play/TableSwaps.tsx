import { useState } from "react";
import { toast } from "../../components/feedback/Toast";
import { Button } from "../../components/ui/Button";
import { userMessage } from "../../services/errors";
import { actOnExchange, type Exchange } from "../../services/omiku/exchanges";
import { refreshExchanges, useExchanges } from "../friends/ExchangePages";
import type { Seat } from "./gameReducer";
import styles from "./PlayerCard.module.css";

/** Agreed trades with someone at this table that I still have to swap ("Before you start", "Before you leave"). */
export function useTableSwaps(seats: Seat[]) {
  const exchanges = useExchanges();
  const ids = new Set(seats.map((s) => s.userId).filter(Boolean));
  return (exchanges.data ?? []).filter((e) => e.kind === "trade" && e.status === "agreed" && !e.iSwapped && ids.has(e.other.id));
}

/** One row per swap with "Swap now" (marks my side; the friend confirms on their phone). */
export function TableSwaps({ swaps }: { swaps: Exchange[] }) {
  const [busy, setBusy] = useState<number | null>(null);
  const swap = async (e: Exchange) => {
    setBusy(e.id);
    try {
      const status = await actOnExchange(e.id, "swapped");
      toast({ label: status === "done" ? "Swapped · collections updated" : `Waiting for ${e.other.name} to confirm`, icon: "swap" });
    } catch (err) {
      toast({ label: userMessage(err), icon: "alert" });
    } finally {
      await refreshExchanges();
      setBusy(null);
    }
  };
  return (
    <div className={styles.sheetList}>
      {swaps.map((e) => {
        const get = e.items.find((i) => !i.mine);
        return (
          <div key={e.id} className={styles.swapRow}>
            <span className="t-body-m">
              {get?.name ?? "Cards"} · swap with {e.other.name}
            </span>
            <Button variant="secondary" state={busy === e.id ? "loading" : "default"} onPress={() => void swap(e)}>
              Swap now
            </Button>
          </div>
        );
      })}
    </div>
  );
}
