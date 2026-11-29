import type { ReactNode } from "react";
import { Link } from "react-router";
import { Avatar } from "../../components/ui/Avatar";
import type { Person } from "../../services/omiku/friends";
import styles from "./Friends.module.css";

/** Person Row: avatar, name, one line, optional action. Friends show in their profile colour (data-theme). */
export function PersonRow({ person, subtitle, action }: { person: Person; subtitle: string; action?: ReactNode }) {
  return (
    <div className={`${styles.person} ${person.relation === "friend" ? styles.tinted : ""}`} data-theme={person.relation === "friend" ? (person.cardColor ?? undefined) : undefined}>
      <Link to={`/u/${person.id}`} className={styles.personLink}>
        <Avatar name={person.username ?? person.displayName} />
        <span className={styles.personText}>
          <span className="t-subtitle-m">{person.username ?? person.displayName}</span>
          <span className={`${styles.soft} t-body-s`}>{subtitle}</span>
        </span>
      </Link>
      {action && <span className={styles.personAction}>{action}</span>}
    </div>
  );
}
