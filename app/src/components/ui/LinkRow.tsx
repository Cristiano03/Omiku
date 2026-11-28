import { Link } from "react-router";
import { Icon, type IconName } from "../icons/Icon";
import s from "./rows.module.css";

type LinkRowProps = { icon: IconName; title: string; subtitle?: string } & ({ href: string; onPress?: never } | { onPress: () => void; href?: never });

/** Row inside a grouped card: icon, title, optional subtitle, chevron. */
export function LinkRow({ icon, title, subtitle, href, onPress }: LinkRowProps) {
  const content = (
    <>
      <Icon name={icon} className={s.icon} />
      <span className={s.text}>
        <span className="t-subtitle-m">{title}</span>
        {subtitle && <span className={`${s.sub} t-body-s`}>{subtitle}</span>}
      </span>
      <Icon name="chevron" className={s.chevron} />
    </>
  );
  return href ? (
    <Link to={href} className={`${s.row} ${s.tall}`}>
      {content}
    </Link>
  ) : (
    <button type="button" className={`${s.row} ${s.tall}`} onClick={onPress}>
      {content}
    </button>
  );
}
