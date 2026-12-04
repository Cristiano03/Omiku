import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { queryClient } from "../../app/queryClient";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { IconButton } from "../../components/ui/IconButton";
import { SearchField } from "../../components/ui/SearchField";
import { QuickAction } from "../../components/ui/Small";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { formatPrice } from "../../lib/formatPrice";
import { userMessage } from "../../services/errors";
import { actOnExchange, changeTrade, createExchange, exchangesList, friendItems, needsMe, type Exchange, type Kind } from "../../services/omiku/exchanges";
import { accountId, useAccount } from "../auth/account";
import { useCollection } from "../collection";
import { refreshDecks } from "../decks/data";
import { useFriends } from "./data";
import styles from "./Exchanges.module.css";

const useUid = () => {
  const a = useAccount();
  return a.status === "account" ? a.session.user.id : null;
};
export function useExchanges() {
  const uid = useUid();
  return useQuery({ queryKey: ["exchanges", uid], queryFn: () => exchangesList(uid!), enabled: !!uid, staleTime: 15_000 });
}
const refreshExchanges = () => Promise.all([queryClient.invalidateQueries({ queryKey: ["exchanges", accountId()] }), refreshDecks()]);

const KIND_PATH: Record<Kind, string> = { trade: "trade", gift: "gift", loan: "loan" };
const NEW_PATH: Record<Kind, string> = { trade: "/trade/new", gift: "/give/new", loan: "/lend/new" };
const KIND_LABEL: Record<Kind, string> = { trade: "Trades", gift: "Gifts", loan: "Loans" };
const dueText = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

/** One line about where an exchange stands, from my side. */
function stateOf(e: Exchange): { badge: string; tone: "accent" | "warn" | "plain"; line: string } {
  const who = e.other.name;
  if (e.status === "done") return { badge: "Done", tone: "plain", line: e.kind === "gift" ? (e.started ? `To ${who}` : `From ${who}`) : `With ${who}` };
  if (e.status === "declined") return { badge: "Declined", tone: "plain", line: `With ${who}` };
  if (e.status === "canceled") return { badge: "Canceled", tone: "plain", line: `With ${who}` };
  if (e.status === "returned") return { badge: "Given back", tone: "plain", line: e.started ? `Lent to ${who}` : `From ${who}` };
  if (e.kind === "trade") {
    if (e.status === "agreed") return { badge: "Agreed", tone: "plain", line: `With ${who} · swap next game` };
    return e.myTurn ? { badge: "Your turn", tone: "accent", line: `With ${who}` } : { badge: "Waiting", tone: "plain", line: `With ${who}` };
  }
  if (e.kind === "gift") return e.started ? { badge: "Sent", tone: "plain", line: `To ${who}` } : { badge: "New", tone: "accent", line: `From ${who} · for you` };
  if (e.status === "agreed") return { badge: e.started ? "Lent" : "Borrowed", tone: "warn", line: `${e.started ? `To ${who}` : `From ${who}`} · back by ${dueText(e.dueDate)}` };
  return e.started ? { badge: "Sent", tone: "plain", line: `To ${who}` } : { badge: "New", tone: "accent", line: `From ${who} · to borrow` };
}

/** Exchanges (/friends/exchanges): trades, gifts and loans, the ones waiting for you first. */
export function ExchangesPage({ pane }: { pane?: boolean } = {}) {
  const navigate = useNavigate();
  const list = useExchanges();
  const [creating, setCreating] = useState(false);
  const all = list.data ?? [];
  const active = all.filter((e) => e.status === "open" || e.status === "agreed");
  const past = all.filter((e) => !active.includes(e)).slice(0, 10);
  const row = (e: Exchange) => {
    const s = stateOf(e);
    const first = e.items.find((i) => i.mine !== (e.kind === "trade")) ?? e.items[0];
    return (
      <button key={e.id} type="button" className={styles.row} onClick={() => navigate(`/${KIND_PATH[e.kind]}/${e.id}`)}>
        {first?.image ? <img className={styles.thumb} src={first.image} alt="" /> : <span className={styles.thumb} />}
        <span className={styles.text}>
          <span className="t-subtitle-m">
            {first?.name ?? "Cards"}
            {e.items.length > 1 && ` +${e.items.length - 1}`}
          </span>
          <span className={`${styles.muted} t-caption`}>{s.line}</span>
        </span>
        <span className={`${styles.pill} ${styles[s.tone]} t-caption`}>{s.badge}</span>
        <Icon name="chevron" className={styles.chevron} />
      </button>
    );
  };
  return (
    <>
      <Screen>
        <DetailHeader parent="/friends" back={!pane} />
        <div className={styles.page}>
          <PageHeader title="Exchanges" actions={<IconButton icon="plus" label="New exchange" onPress={() => setCreating(true)} />} />
          {list.isPending ? (
            <div className={styles.loading} role="status" aria-label="Loading exchanges">
              <Spinner />
            </div>
          ) : list.isError ? (
            <EmptyState icon="alert" title="Can't load your exchanges" text={userMessage(list.error)} primary={{ label: "Try again", onPress: () => list.refetch() }} />
          ) : !all.length ? (
            <EmptyState icon="swap" title="No exchanges yet" text="Trade, give or lend cards to your friends. You swap them in person; Omiku keeps both collections right." primary={{ label: "New exchange", icon: "plus", onPress: () => setCreating(true) }} />
          ) : (
            <>
              {(["trade", "gift", "loan"] as const).map((k) => {
                const items = active.filter((e) => e.kind === k).sort((a, b) => Number(needsMe(b)) - Number(needsMe(a)));
                return items.length ? (
                  <section key={k} className={styles.section}>
                    <h2 className={`${styles.muted} t-body-s`}>
                      {KIND_LABEL[k]} · {items.length}
                    </h2>
                    <div className={styles.group}>{items.map(row)}</div>
                  </section>
                ) : null;
              })}
              {past.length > 0 && (
                <section className={styles.section}>
                  <h2 className={`${styles.muted} t-body-s`}>Past</h2>
                  <div className={styles.group}>{past.map(row)}</div>
                </section>
              )}
            </>
          )}
        </div>
      </Screen>
      <NewExchangeSheet open={creating} onClose={() => setCreating(false)} />
    </>
  );
}

/** ⧉ New exchange: what (trade, give, lend), then who. With `friend` it skips the who. */
export function NewExchangeSheet({ open, onClose, friend }: { open: boolean; onClose: () => void; friend?: { id: string; name: string } }) {
  const navigate = useNavigate();
  const friends = useFriends();
  const [kind, setKind] = useState<Kind>("trade");
  const go = (k: Kind, id: string) => (onClose(), navigate(`${NEW_PATH[k]}?with=${id}`));
  const mine = (friends.data ?? []).filter((f) => f.relation === "friend");
  return (
    <Sheet open={open} onClose={onClose} closeButton title={friend ? `Exchange with ${friend.name}` : "New exchange"} subtitle={friend ? undefined : "Pick what, then who"}>
      <div className={styles.sheet}>
        {friend ? (
          <div className={styles.group}>
            <FieldRow label="Trade" value="Swap cards" onPress={() => go("trade", friend.id)} />
            <FieldRow label="Give a card" value="A gift, nothing back" onPress={() => go("gift", friend.id)} />
            <FieldRow label="Lend a card" value="Given back later" onPress={() => go("loan", friend.id)} />
          </div>
        ) : (
          <>
            <div className={styles.kinds}>
              <QuickAction icon="swap" label="Trade" selected={kind === "trade"} onPress={() => setKind("trade")} />
              <QuickAction icon="share" label="Give" selected={kind === "gift"} onPress={() => setKind("gift")} />
              <QuickAction icon="refresh" label="Lend" selected={kind === "loan"} onPress={() => setKind("loan")} />
            </div>
            <h3 className={`${styles.muted} t-body-s`}>With</h3>
            {mine.map((f) => (
              <button key={f.id} type="button" className={styles.friend} data-theme={f.cardColor ?? undefined} onClick={() => go(kind, f.id)}>
                <Avatar name={f.username ?? f.displayName} />
                <span className="t-subtitle-m">{f.username ?? f.displayName}</span>
              </button>
            ))}
            {!mine.length && <p className={`${styles.muted} t-body-s`}>Add friends first: exchanges are between friends.</p>}
          </>
        )}
      </div>
    </Sheet>
  );
}

type Draft = { itemId: number; qty: number; mine: boolean; name: string; image: string | null; priceEur: number | null; note: string; isNew?: boolean };

/** Trade · New / Give · New / Lend · New (/trade/new?with=…), and Change on an open trade (/trade/:id?edit=1). */
export function ComposeExchangePage({ kind }: { kind: Kind }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { id } = useParams();
  const exchanges = useExchanges();
  const friends = useFriends();
  const editing = id ? exchanges.data?.find((e) => e.id === Number(id)) : undefined;
  const withId = editing?.other.id ?? params.get("with") ?? "";
  const friend = friends.data?.find((f) => f.id === withId);
  const name = editing?.other.name ?? friend?.username ?? friend?.displayName ?? "your friend";
  const [items, setItems] = useState<Draft[] | null>(null);
  const [picking, setPicking] = useState<"mine" | "theirs" | null>(null);
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  if (id && !editing) return exchanges.isPending ? null : <Navigate to="/friends/exchanges" replace />;
  const draft: Draft[] =
    items ??
    (editing?.items.map((i) => ({ itemId: i.itemId, qty: i.qty, mine: i.mine, name: i.name, image: i.image, priceEur: i.priceEur, note: i.decks.length ? `In your ${i.decks[0]} deck` : "" })) ?? []);
  const get = draft.filter((d) => !d.mine);
  const give = draft.filter((d) => d.mine);
  const sum = (l: Draft[]) => l.reduce((n, d) => n + (d.priceEur ?? 0) * d.qty, 0);
  const toggle = (d: Draft) => setItems(draft.some((x) => x.itemId === d.itemId) ? draft.filter((x) => x.itemId !== d.itemId) : [...draft, d]);

  const send = async () => {
    setBusy(true);
    try {
      const picks = draft.map((d) => ({ itemId: d.itemId, qty: d.qty }));
      let exId = editing?.id;
      if (editing) await changeTrade(editing.id, picks);
      else exId = await createExchange(kind, withId, picks, kind === "loan" ? due || null : null);
      await refreshExchanges();
      toast({ label: kind === "trade" ? `Sent to ${name}` : kind === "gift" ? `Gift sent to ${name}` : `Loan sent to ${name}`, icon: "swap" });
      navigate(`/${KIND_PATH[kind]}/${exId}`, { replace: true });
    } catch (e) {
      toast({ label: userMessage(e), icon: "alert" });
    } finally {
      setBusy(false);
    }
  };
  const title = kind === "trade" ? `Trade with ${name}` : kind === "gift" ? `Give to ${name}` : `Lend to ${name}`;
  const ready = kind === "trade" ? get.length > 0 && give.length > 0 : give.length > 0;
  const list = (l: Draft[]) =>
    l.map((d) => (
      <button key={d.itemId} type="button" className={styles.row} onClick={() => toggle(d)} aria-label={`Remove ${d.name}`}>
        {d.image ? <img className={styles.thumb} src={d.image} alt="" /> : <span className={styles.thumb} />}
        <span className={styles.text}>
          <span className="t-subtitle-m">{d.name}</span>
          {d.note && <span className={`${styles.muted} t-caption`}>{d.note}</span>}
        </span>
        <span className="t-body-m">{formatPrice(d.priceEur)}</span>
        <Icon name="close" className={styles.chevron} />
      </button>
    ));

  return (
    <>
      <Screen>
        <DetailHeader parent="/friends/exchanges" />
        <div className={styles.page}>
          <PageHeader title={title} subtitle={kind === "trade" ? "You swap the cards in person" : kind === "gift" ? "A gift, nothing back" : "It comes back to you"} />
          {kind === "trade" && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>You get · {formatPrice(sum(get))}</h2>
              <div className={styles.group}>
                {list(get)}
                <FieldRow label={`Add ${name}’s cards`} onPress={() => setPicking("theirs")} />
              </div>
            </section>
          )}
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>
              {kind === "loan" ? "You lend" : "You give"} · {formatPrice(sum(give))}
            </h2>
            <div className={styles.group}>
              {list(give)}
              <FieldRow label="Add your cards" onPress={() => setPicking("mine")} />
            </div>
          </section>
          {kind === "loan" && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>Back by</h2>
              <TextField label="Give it back by" type="text" value={due} placeholder="YYYY-MM-DD" onChange={(v) => setDue(v.replace(/[^\d-]/g, "").slice(0, 10))} />
              {/* shortcut: reminders on the day and at the next game come with notifications. */}
            </section>
          )}
        </div>
      </Screen>
      <ActionBar
        primary={{
          label: editing ? `Send to ${name}` : kind === "trade" ? `Send to ${name}` : kind === "gift" ? "Send gift" : "Lend",
          state: busy ? "loading" : ready && (kind !== "loan" || !due || /^\d{4}-\d{2}-\d{2}$/.test(due)) ? "default" : "disabled",
          onPress: send,
        }}
      />
      {picking === "mine" && <MyCardsSheet picked={draft} onToggle={toggle} onClose={() => setPicking(null)} />}
      {picking === "theirs" && <TheirCardsSheet user={withId} name={name} picked={draft} onToggle={toggle} onClose={() => setPicking(null)} />}
    </>
  );
}

function MyCardsSheet({ picked, onToggle, onClose }: { picked: Draft[]; onToggle: (d: Draft) => void; onClose: () => void }) {
  const collection = useCollection();
  const [q, setQ] = useState("");
  const list = (collection.data ?? []).filter((g) => g.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 60);
  return (
    <Sheet open onClose={onClose} closeButton title="Your cards" subtitle={`${picked.filter((p) => p.mine).length} picked`}>
      <div className={styles.sheet}>
        <SearchField value={q} onChange={setQ} placeholder="Filter your cards" />
        <div className={styles.group}>
          {list.map((g) => {
            const on = picked.some((p) => p.itemId === g.id);
            return (
              <button
                key={g.id}
                type="button"
                className={styles.row}
                aria-pressed={on}
                onClick={() => onToggle({ itemId: g.id, qty: 1, mine: true, name: g.name, image: g.image, priceEur: g.priceEur, note: g.inDecks ? "In one of your decks" : `${g.set.toUpperCase()} · ${g.free} available` })}
              >
                {g.image ? <img className={styles.thumb} src={g.image} alt="" /> : <span className={styles.thumb} />}
                <span className={styles.text}>
                  <span className="t-subtitle-m">{g.name}</span>
                  <span className={`${styles.muted} t-caption`}>{g.inDecks ? `${g.inDecks} in decks · ${g.free} available` : `${g.set.toUpperCase()} · ${g.free} available`}</span>
                </span>
                <span className="t-body-m">{formatPrice(g.priceEur)}</span>
                {on && <Icon name="check" className={styles.check} />}
              </button>
            );
          })}
        </div>
        <Button onPress={onClose}>Done</Button>
      </div>
    </Sheet>
  );
}

function TheirCardsSheet({ user, name, picked, onToggle, onClose }: { user: string; name: string; picked: Draft[]; onToggle: (d: Draft) => void; onClose: () => void }) {
  const uid = useUid();
  const items = useQuery({ queryKey: ["friendItems", uid, user], queryFn: () => friendItems(user), enabled: !!uid && !!user });
  const [q, setQ] = useState("");
  const list = (items.data ?? []).filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  // Cards that fit your decks or wishlist first.
  const sorted = [...list].sort((a, b) => Number(!!b.deckName || b.wished) - Number(!!a.deckName || a.wished)).slice(0, 80);
  return (
    <Sheet open onClose={onClose} closeButton title={`${name}’s cards`} subtitle="Only the cards they share with friends">
      <div className={styles.sheet}>
        <SearchField value={q} onChange={setQ} placeholder="Filter cards" />
        {items.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading">
            <Spinner />
          </div>
        ) : (
          <div className={styles.group}>
            {sorted.map((c) => {
              const on = picked.some((p) => p.itemId === c.itemId);
              const note = c.deckName ? `For your ${c.deckName}` : c.wished ? "On your wishlist" : `${c.set.toUpperCase()} · ${c.condition}`;
              return (
                <button
                  key={c.itemId}
                  type="button"
                  className={styles.row}
                  aria-pressed={on}
                  disabled={c.inTrade && !on}
                  onClick={() => onToggle({ itemId: c.itemId, qty: 1, mine: false, name: c.name, image: c.image, priceEur: c.priceEur, note })}
                >
                  {c.image ? <img className={styles.thumb} src={c.image} alt="" /> : <span className={styles.thumb} />}
                  <span className={styles.text}>
                    <span className="t-subtitle-m">{c.name}</span>
                    <span className={`${styles.muted} t-caption`}>{c.inTrade && !on ? "In another trade" : note}</span>
                  </span>
                  <span className="t-body-m">{formatPrice(c.priceEur)}</span>
                  {on && <Icon name="check" className={styles.check} />}
                </button>
              );
            })}
          </div>
        )}
        <p className={`${styles.muted} t-caption`}>Tap a card to add it. Cards already in another trade can’t be added twice.</p>
        <Button onPress={onClose}>Done</Button>
      </div>
    </Sheet>
  );
}

/** Trade / Gift / Loan (/trade/:id, /gift/:id, /loan/:id): the cards and what you can do now. */
export function ExchangePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const exchanges = useExchanges();
  const [busy, setBusy] = useState(false);
  const e = exchanges.data?.find((x) => x.id === Number(id));
  if (exchanges.isPending)
    return (
      <Screen>
        <DetailHeader parent="/friends/exchanges" />
        <div className={styles.loading} role="status" aria-label="Loading">
          <Spinner />
        </div>
      </Screen>
    );
  if (!e)
    return (
      <Screen>
        <DetailHeader parent="/friends/exchanges" />
        <EmptyState icon="swap" title="Exchange not found" text="It may have been canceled." />
      </Screen>
    );
  const who = e.other.name;
  const act = async (action: "accept" | "decline" | "cancel" | "swapped" | "returned") => {
    setBusy(true);
    try {
      const status = await actOnExchange(e.id, action);
      await refreshExchanges();
      const done: Record<string, string> = {
        accept: e.kind === "gift" ? "Added to your collection" : e.kind === "loan" ? "Borrowed" : "Trade accepted",
        decline: e.kind === "trade" ? "Trade declined" : "Declined",
        cancel: "Canceled",
        swapped: status === "done" ? "Swapped · collections updated" : `Waiting for ${who} to confirm`,
        returned: "Marked as given back",
      };
      toast({ label: done[action], icon: "swap" });
    } catch (err) {
      toast({ label: userMessage(err), icon: "alert" });
    } finally {
      setBusy(false);
    }
  };
  const get = e.items.filter((i) => !i.mine);
  const give = e.items.filter((i) => i.mine);
  const sum = (l: typeof e.items) => l.reduce((n, i) => n + (i.priceEur ?? 0) * i.qty, 0);
  const title = e.kind === "trade" ? `Trade with ${who}` : e.kind === "gift" ? (e.started ? `Gift to ${who}` : `Gift from ${who}`) : e.started ? `Lent to ${who}` : `Lent by ${who}`;

  let subtitle = "";
  let primary: { label: string; onPress: () => void; state?: "default" | "disabled" | "loading" } | null = null;
  const secondary: { label: string; danger?: boolean; onPress: () => void }[] = [];
  if (e.status === "open") {
    if (e.kind === "trade" && e.myTurn) {
      subtitle = e.items.some((i) => i.isNew) && e.started ? `${who} changed it. Your turn.` : `${who} wants to trade. Your turn.`;
      primary = { label: "Accept", onPress: () => void act("accept") };
      secondary.push({ label: "Change", onPress: () => navigate(`/trade/${e.id}/edit`) }, { label: "Decline", danger: true, onPress: () => void act("decline") });
    } else if (e.started) {
      subtitle = `Waiting for ${who}`;
      secondary.push({ label: e.kind === "trade" ? "Cancel trade" : "Cancel", danger: true, onPress: () => void act("cancel") });
    } else {
      subtitle = e.kind === "gift" ? `${who} has a spare copy for you` : `Give it back by ${dueText(e.dueDate) || "when you agree"}`;
      primary = { label: e.kind === "gift" ? "Accept gift" : "Borrow it", onPress: () => void act("accept") };
      secondary.push({ label: "Decline", danger: true, onPress: () => void act("decline") });
    }
  } else if (e.status === "agreed" && e.kind === "trade") {
    subtitle = e.iSwapped ? `You tapped We swapped · waiting for ${who}` : "Swap the cards next time you play together";
    primary = e.iSwapped ? { label: `Waiting for ${who}…`, state: "disabled", onPress: () => undefined } : { label: "We swapped", onPress: () => void act("swapped") };
    if (e.started && !e.iSwapped) secondary.push({ label: "Cancel trade", danger: true, onPress: () => void act("cancel") });
  } else if (e.status === "agreed" && e.kind === "loan") {
    subtitle = `Give it back by ${dueText(e.dueDate) || "when you agree"}`;
    primary = { label: "Mark as given back", onPress: () => void act("returned") };
  } else {
    subtitle =
      e.status === "done"
        ? e.kind === "trade"
          ? "Trade done. Both collections are updated; cards that left a deck show as missing there."
          : e.started
            ? `${who} has it now`
            : "It's in your collection"
        : e.status === "returned"
          ? "Given back"
          : e.status === "declined"
            ? "Declined"
            : "Canceled";
  }

  const list = (l: typeof e.items) =>
    l.map((i) => (
      <button key={i.itemId} type="button" className={styles.row} onClick={() => navigate(`/card/${i.printingId}`)}>
        {i.image ? <img className={styles.thumb} src={i.image} alt="" /> : <span className={styles.thumb} />}
        <span className={styles.text}>
          <span className="t-subtitle-m">
            {i.qty > 1 && `${i.qty} × `}
            {i.name}
          </span>
          <span className={`${styles.muted} t-caption`}>{i.decks.length ? `In your ${i.decks[0]} deck` : i.mine ? "From your collection" : `From ${who}`}</span>
          {i.isNew && <Badge label="New" />}
        </span>
        <span className="t-body-m">{formatPrice(i.priceEur)}</span>
        <Icon name="chevron" className={styles.chevron} />
      </button>
    ));

  return (
    <>
      <Screen>
        <DetailHeader parent="/friends/exchanges" />
        <div className={styles.page}>
          <PageHeader title={title} subtitle={subtitle} />
          {get.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>
                {e.kind === "loan" ? "You borrow" : "You get"} · {formatPrice(sum(get))}
              </h2>
              <div className={styles.group}>{list(get)}</div>
            </section>
          )}
          {give.length > 0 && (
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>
                {e.kind === "loan" ? "You lend" : "You give"} · {formatPrice(sum(give))}
              </h2>
              <div className={styles.group}>{list(give)}</div>
            </section>
          )}
          {secondary.length > 0 && (
            <div className={styles.buttons}>
              {secondary.map((b) => (
                <Button key={b.label} variant={b.danger ? "danger" : "secondary"} state={busy ? "loading" : "default"} onPress={b.onPress}>
                  {b.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </Screen>
      {primary && <ActionBar primary={{ label: primary.label, state: busy ? "loading" : (primary.state ?? "default"), onPress: primary.onPress }} />}
    </>
  );
}
