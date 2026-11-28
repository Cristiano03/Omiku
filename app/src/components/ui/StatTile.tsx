import s from "./bits.module.css";

/** One key number with a label. With onPress the tile becomes a button. */
export function StatTile({ value, label, onPress }: { value: string | number; label: string; onPress?: () => void }) {
  const content = (
    <>
      <span className="t-title-m">{value}</span>
      <span className={`${s.muted} t-caption`}>{label}</span>
    </>
  );
  return onPress ? (
    <button type="button" className={s.stat} onClick={onPress}>
      {content}
    </button>
  ) : (
    <div className={s.stat}>{content}</div>
  );
}
