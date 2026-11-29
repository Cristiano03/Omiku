import { Icon } from "../icons/Icon";
import s from "./rows.module.css";

/** Label / value row in detail lists (type, rarity, artist). With onPress it becomes a button with a chevron. */
export function DetailRow({ label, value, onPress, tone }: { label: string; value: string; onPress?: () => void; tone?: "accent" | "muted" }) {
  const content = (
    <>
      <span className={s.label}>{label}</span>
      <span className={`${s.value} ${tone ? s[tone] : ""}`}>{value}</span>
      {onPress && <Icon name="chevron" className={s.chevron} />}
    </>
  );
  return onPress ? (
    <button type="button" className={`${s.detail} ${s.row} t-body-s`} onClick={onPress}>
      {content}
    </button>
  ) : (
    <div className={`${s.detail} t-body-s`}>{content}</div>
  );
}
