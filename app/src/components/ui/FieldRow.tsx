import { Icon } from "../icons/Icon";
import s from "./rows.module.css";

type FieldRowProps = { label: string; value?: string; onPress: () => void; destructive?: boolean };

/** Tappable row in a grouped card: label, value, chevron. For pickers and links. */
export function FieldRow({ label, value, onPress, destructive }: FieldRowProps) {
  return (
    <button type="button" className={`${s.row} t-body-m`} onClick={onPress}>
      <span className={destructive ? s.danger : value ? s.label : `${s.label} ${s.fill}`}>{label}</span>
      {value && <span className={s.value}>{value}</span>}
      <Icon name="chevron" className={s.chevron} />
    </button>
  );
}
