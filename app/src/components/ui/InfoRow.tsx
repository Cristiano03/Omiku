import { Icon, type IconName } from "../icons/Icon";
import s from "./rows.module.css";

/** Non-interactive row that explains something: icon, title, one line of detail. */
export function InfoRow({ icon, title, subtitle }: { icon: IconName; title: string; subtitle: string }) {
  return (
    <div className={`${s.row} ${s.tall}`} style={{ gap: "var(--space-14)" }}>
      <Icon name={icon} className={s.icon} />
      <span className={s.text}>
        <span className="t-body-m">{title}</span>
        <span className={`${s.sub} t-caption`}>{subtitle}</span>
      </span>
    </div>
  );
}
