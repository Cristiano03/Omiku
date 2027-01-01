import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { queryClient } from "../../app/queryClient";
import { toast } from "../../components/feedback/Toast";
import { Icon } from "../../components/icons/Icon";
import { Sheet } from "../../components/layout/Sheet";
import { Badge } from "../../components/ui/Badge";
import { Avatar } from "../../components/ui/Avatar";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import { addComment, ago, deckSocial, deleteComment, feed, listComments, setLike, type FeedItem, type Social } from "../../services/omiku/social";
import { accountId, useAccountId } from "../auth/account";
import { DeckLink } from "../decks/DeckBox";
import styles from "./Social.module.css";

export const useFeed = () => {
  const uid = useAccountId();
  return useQuery({ queryKey: ["feed", uid], queryFn: () => feed(), enabled: !!uid, staleTime: 30_000 });
};
export const useDeckSocial = (deckId: number) => {
  const uid = useAccountId();
  return useQuery({ queryKey: ["social", uid, deckId], queryFn: () => deckSocial(deckId), enabled: !!uid && deckId > 0, staleTime: 30_000 });
};
const refreshSocial = () => Promise.all(["feed", "social", "comments"].map((k) => queryClient.invalidateQueries({ queryKey: [k, accountId()] })));

/** ♥ 24 · 💬 6 under a deck. The heart answers at once; the server confirms. */
export function SocialBar({ deckId, social, onComments, extra }: { deckId: number; social: Social; onComments: () => void; extra?: React.ReactNode }) {
  const [liked, setLiked] = useState(social.liked);
  const likes = social.likes + (liked === social.liked ? 0 : liked ? 1 : -1);
  const toggle = async () => {
    const next = !liked;
    setLiked(next);
    try {
      await setLike(deckId, next);
      await refreshSocial();
    } catch (e) {
      setLiked(!next);
      toast({ label: userMessage(e), icon: "alert" });
    }
  };
  return (
    <div className={styles.bar}>
      <button type="button" className={`${styles.count} t-body-s`} aria-pressed={liked} aria-label={liked ? `Unlike, ${likes} likes` : `Like, ${likes} likes`} onClick={() => void toggle()}>
        <Icon name="like" className={liked ? `${styles.icon} ${styles.liked}` : styles.icon} />
        {likes}
      </button>
      <button type="button" className={`${styles.count} t-body-s`} aria-label={`Comments, ${social.comments}`} onClick={onComments}>
        <Icon name="comment" className={styles.icon} />
        {social.comments}
      </button>
      <span className={styles.spacer} />
      {extra}
    </div>
  );
}

/** One feed item: who, when, what they wrote, the deck, likes and comments. */
export function PostCard({ item, artist, onComments }: { item: FeedItem; artist?: string; onComments: () => void }) {
  const me = accountId() === item.author.id;
  const deckHref = me ? `/deck/${item.deck.id}` : `/u/${item.author.id}/deck/${item.deck.id}`;
  const meta = [item.deck.bracket && `Bracket ${item.deck.bracket}`, item.deck.playstyle, artist && `Art: ${artist}`].filter(Boolean).join(" · ");
  const missing = 100 - item.deck.cards;
  return (
    <article className={styles.post}>
      <Link to={me ? "/me" : `/u/${item.author.id}`} className={styles.author}>
        <Avatar name={item.author.username ?? item.author.displayName} size={32} />
        <span className="t-subtitle-m">{me ? "You" : (item.author.username ?? item.author.displayName)}</span>
        <span className={`${styles.muted} t-caption`}>{ago(item.at)}</span>
      </Link>
      {item.body && <p className="t-body-s-medium">{item.body}</p>}
      <div className={styles.deck}>
        <DeckLink deck={item.deck} to={deckHref} slot={`post:${item.at}`} className={styles.box} decorative />
        <div className={styles.deckText}>
          <Link to={deckHref} className={styles.deckLink}>
            <span className="t-title-s">{item.deck.name}</span>
            {meta && <span className={`${styles.muted} t-caption`}>{meta}</span>}
            {missing > 0 && <Badge tone="warning" label={`${missing} ${missing === 1 ? "card" : "cards"} to go`} />}
          </Link>
          <SocialBar
            deckId={item.deck.id}
            social={item}
            onComments={onComments}
            extra={
              !me && (
                <Link to={deckHref} className={styles.count} aria-label={`Open ${item.deck.name} to clone it`}>
                  <Icon name="copy" className={styles.icon} />
                </Link>
              )
            }
          />
        </div>
      </div>
    </article>
  );
}

/** ♥ 31 · 💬 4 under a box on a profile: just the counts, the deck page has the buttons. */
export function DeckCounts({ deckId }: { deckId: number }) {
  const { data } = useDeckSocial(deckId);
  return (
    <span className={`${styles.counts} t-caption`}>
      {data && (
        <>
          <Icon name="like" />
          <span aria-label={`${data.likes} likes`}>{data.likes}</span>
          <Icon name="comment" />
          <span aria-label={`${data.comments} comments`}>{data.comments}</span>
        </>
      )}
    </span>
  );
}

/** ⧉ Comments of a deck: oldest first, then the field to add one. */
export function CommentsSheet({ deckId, open, onClose }: { deckId: number | null; open: boolean; onClose: () => void }) {
  const uid = useAccountId();
  const comments = useQuery({ queryKey: ["comments", uid, deckId], queryFn: () => listComments(deckId!), enabled: !!uid && !!deckId && open });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!deckId || !text.trim()) return;
    setBusy(true);
    try {
      await addComment(deckId, text);
      setText("");
      await refreshSocial();
    } catch (e) {
      toast({ label: userMessage(e), icon: "alert" });
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: number) => {
    try {
      await deleteComment(id);
      await refreshSocial();
    } catch (e) {
      toast({ label: userMessage(e), icon: "alert" });
    }
  };
  const list = comments.data ?? [];
  return (
    <Sheet open={open} onClose={onClose} title="Comments">
      <div className={styles.comments}>
        {comments.isPending ? (
          <div className={styles.loading} role="status" aria-label="Loading comments">
            <Spinner />
          </div>
        ) : !list.length ? (
          <div className={styles.empty}>
            <span className="t-subtitle-m">No comments yet</span>
            <span className={`${styles.muted} t-body-s`}>Be the first to chime in.</span>
          </div>
        ) : (
          list.map((c) => (
            <div key={c.id} className={styles.comment}>
              <Avatar name={c.username ?? c.displayName} size={32} />
              <span className={styles.commentText}>
                <span className={`${styles.muted} t-caption`}>
                  {[c.mine ? "You" : (c.username ?? c.displayName), c.isAuthor && "author", ago(c.at)].filter(Boolean).join(" · ")}
                </span>
                <span className="t-body-m">{c.body}</span>
              </span>
              {c.mine && (
                <button type="button" className={styles.delete} aria-label="Delete comment" onClick={() => void remove(c.id)}>
                  <Icon name="trash" />
                </button>
              )}
            </div>
          ))
        )}
        <form
          className={styles.compose}
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input className={`${styles.input} t-body-m`} value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} placeholder="Add a comment…" aria-label="Add a comment" />
          <button type="submit" className={`${styles.send} t-body-m`} disabled={busy || !text.trim()}>
            Send
          </button>
        </form>
      </div>
    </Sheet>
  );
}
