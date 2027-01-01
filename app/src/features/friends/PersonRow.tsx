import type { ReactNode } from "react";
import { Link } from "react-router";
import { Avatar } from "../../components/ui/Avatar";
import type { Person } from "../../services/omiku/friends";
import styles from "./Friends.module.css";

/** Person Row: avatar, name, one line, optional action. Friends and requests show in their profile colour (data-theme); a request has its buttons underneath. */
export function PersonRow({ person, subtitle, action, onOpen, selected }: { person: Person; subtitle: string; action?: ReactNode; onOpen?: () => void; selected?: boolean }) {
  const incoming = person.relation === "incoming";
  const tinted = incoming || person.relation === "friend";
  const name = person.username ?? person.displayName;
  const content = (
    <>
      <Avatar name={name} />
      <span className={styles.personText}>
        <span className="t-subtitle-m">{name}</span>
        <span className={`${styles.soft} t-body-s`}>{subtitle}</span>
      </span>
    </>
  );
  return (
    <div
      className={`${styles.person} ${tinted ? styles.tinted : ""} ${incoming ? styles.request : ""} ${selected ? styles.picked : ""}`}
      data-theme={tinted ? (person.cardColor ?? undefined) : undefined}
    >
      {onOpen ? (
        <button type="button" className={styles.personLink} aria-pressed={selected} onClick={onOpen}>
          {content}
        </button>
      ) : (
        <Link to={`/u/${person.id}`} className={styles.personLink}>
          {content}
        </Link>
      )}
      {action && <span className={styles.personAction}>{action}</span>}
    </div>
  );
}
