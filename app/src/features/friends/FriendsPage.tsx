import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { ActionBar } from "../../components/layout/ActionBar";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { Icon } from "../../components/icons/Icon";
import { PageHeader } from "../../components/layout/PageHeader";
import { EmptyState } from "../../components/ui/EmptyState";
import { IconButton } from "../../components/ui/IconButton";
import { SearchField } from "../../components/ui/SearchField";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import { removeFriend, respondToRequest, sendFriendRequest, type Person } from "../../services/omiku/friends";
import { requireAccount } from "../auth/AccountNeeded";
import { useAccount } from "../auth/account";
import { LinkRow } from "../../components/ui/LinkRow";
import { QrCode } from "../../components/ui/QrCode";
import { BadgeButton } from "../../components/ui/BadgeButton";
import { ArtistCredits, useArtists } from "../decks/ArtistCredits";
import { CommentsSheet, PostCard, useFeed } from "./Social";
import { ExchangesPage, useExchanges } from "./ExchangePages";
import { PlayerPage } from "./PlayerPages";
import { Split, SPLIT } from "../../components/layout/Split";
import { useWide } from "../../lib/useWide";
import { needsMe } from "../../services/omiku/exchanges";
import { useProfile } from "../profile/data";
import { friendsSince, refreshFriends, useFriends, usePlayerSearch } from "./data";
import { PersonRow } from "./PersonRow";
import styles from "./Friends.module.css";

/** Runs a friendship change, shows a toast, reads the lists again. */
async function act(change: () => Promise<unknown>, done: string) {
  try {
    await change();
    await refreshFriends();
    toast({ label: done, icon: "people" });
  } catch (e) {
    toast({ label: userMessage(e), icon: "alert" });
  }
}

/** The buttons a person row offers for each relation. */
export function RelationActions({ person }: { person: Person }) {
  const [busy, setBusy] = useState(false);
  const run = (change: () => Promise<unknown>, done: string) => (setBusy(true), void act(change, done).finally(() => setBusy(false)));
  if (person.relation === "incoming")
    return (
      <>
        <button type="button" className={`${styles.small} ${styles.accept} t-body-s`} disabled={busy} onClick={() => run(() => respondToRequest(person.id, true), "You're friends now")}>
          Accept
        </button>
        <button type="button" className={`${styles.small} t-body-s`} disabled={busy} onClick={() => run(() => respondToRequest(person.id, false), "Request declined")}>
          Decline
        </button>
      </>
    );
  if (person.relation === "outgoing")
    return (
      <button type="button" className={`${styles.small} t-body-s`} disabled={busy} onClick={() => run(() => removeFriend(person.id), "Request canceled")}>
        Requested · Cancel
      </button>
    );
  if (person.relation === "none")
    return (
      <button type="button" className={`${styles.small} ${styles.accept} t-body-s`} disabled={busy} onClick={() => run(() => sendFriendRequest(person.id), "Request sent")}>
        Add
      </button>
    );
  return null;
}

/** Without a saved username nobody can find you or send you a request: say so where it matters. */
function UsernameHint() {
  const profile = useProfile();
  if (!profile.data || profile.data.username) return null;
  return <LinkRow icon="user" title="Pick a username" subtitle="So your friends can find you and add you" href="/me/edit" />;
}

/** Friends (/friends): the Latest feed — your friends' decks, newest first, with likes and comments. */
export function FriendsPage({ pane }: { pane?: boolean } = {}) {
  const navigate = useNavigate();
  const split = useWide(SPLIT) && !pane;
  const [params, setParams] = useSearchParams();
  const view = params.get("view") ?? "latest";
  const account = useAccount();
  const friends = useFriends();
  const items = useFeed();
  const [comments, setComments] = useState<number | null>(null);
  const artists = useArtists((items.data ?? []).map((i) => i.deck.artPrintingId));
  const requests = (friends.data ?? []).filter((f) => f.relation === "incoming").length;
  const exchanges = useExchanges();
  const waiting = (exchanges.data ?? []).filter(needsMe).length;
  const hasFriends = (friends.data ?? []).some((f) => f.relation === "friend");
  // Tablet landscape: friends and views on the left, the Latest feed, a friend or Exchanges on the right (?view=, replace).
  if (split && account.status === "account")
    return (
      <Split
        list={<FriendsListPage split={{ view, onView: (v) => setParams({ view: v }, { replace: true }) }} />}
        pane={view === "exchanges" ? <ExchangesPage pane /> : view.startsWith("u:") ? <PlayerPage key={view} paneId={view.slice(2)} /> : <FriendsPage pane />}
      />
    );
  const header = (
    <PageHeader
      title="Friends"
      actions={
        <>
          <BadgeButton icon="swap" label="Exchanges" count={waiting} onPress={() => requireAccount(() => navigate("/friends/exchanges"))} />
          <BadgeButton icon="people" label="Your friends" count={requests} onPress={() => requireAccount(() => navigate("/friends/list"))} />
        </>
      }
    />
  );
  if (account.status !== "account" || (friends.isSuccess && !hasFriends && !requests))
    return (
      <Screen>
        <div className={styles.page}>
          {header}
          {account.status === "account" && <UsernameHint />}
          <EmptyState
            icon="people"
            title="Your playgroup lives here"
            text="Add the people you play with to see their decks, even the ones still in progress."
            primary={{ label: "Invite your playgroup", icon: "people", onPress: () => requireAccount(() => navigate("/friends/invite")) }}
            secondary={{ label: "Find players", icon: "search", onPress: () => requireAccount(() => navigate("/friends/search")) }}
          />
        </div>
      </Screen>
    );
  const list = items.data ?? [];
  return (
    <Screen>
      <div className={styles.page}>
        {header}
        {items.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading">
            <Spinner />
          </div>
        ) : items.isError ? (
          <EmptyState icon="alert" title="Can't load the latest" text={userMessage(items.error)} primary={{ label: "Try again", onPress: () => items.refetch() }} />
        ) : !list.length ? (
          <p className={`${styles.muted} t-body-s`}>Nothing new yet. When your friends build or share a deck, it shows up here.</p>
        ) : (
          list.map((item) => <PostCard key={item.deck.id} item={item} artist={artists.find((a) => a.id === item.deck.artPrintingId)?.artist} onComments={() => setComments(item.deck.id)} />)
        )}
        <ArtistCredits printingIds={list.map((i) => i.deck.artPrintingId)} />
      </div>
      <CommentsSheet deckId={comments} open={comments !== null} onClose={() => setComments(null)} />
    </Screen>
  );
}

/** Your friends (/friends/list): requests, friends, requests you sent. */
export function FriendsListPage({ split }: { split?: { view: string; onView: (v: string) => void } } = {}) {
  const navigate = useNavigate();
  const account = useAccount();
  const friends = useFriends();
  const exchanges = useExchanges();
  const header = (
    <PageHeader
      title={split ? "Friends" : "Your friends"}
      subtitle={friends.data?.some((f) => f.relation === "friend") ? `${friends.data.filter((f) => f.relation === "friend").length} friends` : undefined}
      actions={
        <IconButton icon="qr" label="Invite your playgroup" onPress={() => requireAccount(() => navigate("/friends/invite"))} />
      }
    />
  );
  if (account.status !== "account")
    return (
      <Screen>
      {!split && <DetailHeader parent="/friends" />}
        <div className={styles.page}>
          {header}
          <EmptyState
            icon="people"
            title="Your playgroup lives here"
            text="Add the people you play with to see their decks, even the ones still in progress."
            primary={{ label: "Invite your playgroup", icon: "people", onPress: () => requireAccount(() => navigate("/friends/invite")) }}
          />
        </div>
      </Screen>
    );
  const all = friends.data ?? [];
  const incoming = all.filter((f) => f.relation === "incoming");
  const outgoing = all.filter((f) => f.relation === "outgoing");
  const mine = all.filter((f) => f.relation === "friend");

  return (
    <Screen>
      {!split && <DetailHeader parent="/friends" />}
      <div className={styles.page}>
        {header}
        <Link to="/friends/search" className={`${styles.find} t-body-m`}>
          <Icon name="search" />
          Find players on Omiku
        </Link>
        <UsernameHint />
        {friends.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading friends">
            <Spinner />
          </div>
        ) : friends.isError ? (
          <EmptyState icon="alert" title="Can't load your friends" text={userMessage(friends.error)} primary={{ label: "Try again", onPress: () => friends.refetch() }} />
        ) : !all.length ? (
          <EmptyState
            icon="people"
            title="Your playgroup lives here"
            text="Add the people you play with to see their decks, even the ones still in progress."
            primary={{ label: "Invite your playgroup", icon: "people", onPress: () => navigate("/friends/invite") }}
            secondary={{ label: "Find players", icon: "search", onPress: () => navigate("/friends/search") }}
          />
        ) : (
          <>
            {split && (
              <div className={styles.views}>
                {[
                  ["latest", "Latest"],
                  ["exchanges", `Exchanges${(exchanges.data ?? []).filter(needsMe).length ? ` · ${(exchanges.data ?? []).filter(needsMe).length}` : ""}`],
                ].map(([v, label]) => (
                  <button key={v} type="button" className={`${styles.view} t-body-m`} aria-pressed={split.view === v} onClick={() => split.onView(v)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
            {incoming.length > 0 && (
              <section className={styles.section}>
                <h2 className={`${styles.muted} t-body-s`}>Requests · {incoming.length}</h2>
                {incoming.map((p) => (
                  <PersonRow key={p.id} person={p} subtitle="Wants to be your friend" action={<RelationActions person={p} />} />
                ))}
              </section>
            )}
            <section className={styles.section}>
              <h2 className={`${styles.muted} t-body-s`}>Friends · {mine.length}</h2>
              {mine.map((p) => (
                <PersonRow
                  key={p.id}
                  person={p}
                  onOpen={split ? () => split.onView(`u:${p.id}`) : undefined}
                  selected={split?.view === `u:${p.id}`}
                  subtitle={friendsSince(p.since ?? "")}
                />
              ))}
              {!mine.length && <p className={`${styles.muted} t-body-s`}>No friends yet. Find players or share your invite link.</p>}
            </section>
            {outgoing.length > 0 && (
              <section className={styles.section}>
                <h2 className={`${styles.muted} t-body-s`}>Sent · {outgoing.length}</h2>
                {outgoing.map((p) => (
                  <PersonRow key={p.id} person={p} subtitle="Waiting for an answer" action={<RelationActions person={p} />} />
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </Screen>
  );
}

/** Friends · Search (/friends/search): players by username. */
export function FriendsSearchPage() {
  const [text, setText] = useState("");
  const results = usePlayerSearch(text);
  const q = text.trim();
  return (
    <Screen>
      <DetailHeader parent="/friends" />
      <div className={styles.page}>
        <PageHeader title="Find players" />
        <SearchField value={text} onChange={setText} placeholder="Username" />
        {q.length < 3 ? (
          <p className={`${styles.muted} t-body-s`}>Type at least 3 letters of their username.</p>
        ) : results.isFetching && !results.data ? (
          <div className={styles.loading} role="status" aria-label="Searching">
            <Spinner />
          </div>
        ) : results.isError ? (
          <p className={`${styles.muted} t-body-s`}>{userMessage(results.error)}</p>
        ) : (
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>Players · {results.data?.length ?? 0}</h2>
            {(results.data ?? []).map((p) => (
              <PersonRow
                key={p.id}
                person={p}
                subtitle={p.relation === "friend" ? "Your friend" : p.mutual ? `${p.mutual} ${p.mutual === 1 ? "friend" : "friends"} in common` : "On Omiku"}
                action={<RelationActions person={p} />}
              />
            ))}
          </section>
        )}
      </div>
    </Screen>
  );
}

/** Friends · Invite (/friends/invite): your link; whoever opens it lands on your profile and can add you. */
export function InvitePage() {
  const account = useAccount();
  const id = account.status === "account" ? account.session.user.id : "";
  const link = `${window.location.origin}/u/${id}`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Omiku", text: "Add me on Omiku", url: link });
      else {
        await navigator.clipboard.writeText(link);
        toast({ label: "Link copied", icon: "copy" });
      }
    } catch {
      /* closed the share sheet */
    }
  };
  return (
    <>
    <Screen>
      <DetailHeader parent="/friends" />
      <div className={styles.page}>
        <PageHeader title="Invite your playgroup" subtitle="They open it and add you." />
        <UsernameHint />
        <div className={styles.code}>
          <QrCode value={link} label="Your friend code" />
          <span className="t-subtitle-m">Your friend code</span>
          <span className={`${styles.muted} t-body-s`}>{link}</span>
        </div>
        <p className={`${styles.muted} t-caption`}>Opens Omiku in their browser. No app needed to start.</p>
      </div>
    </Screen>
    <ActionBar primary={{ label: "Share link", icon: "share", onPress: () => void share() }} />
    </>
  );
}
