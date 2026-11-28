import { useId } from "react";
import { Switch } from "./Switch";
import s from "./rows.module.css";

/** Settings row with a switch. The whole row toggles: a label click forwards to the switch. */
export function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <label htmlFor={id} className={`${s.row} t-body-m`}>
      <span className={`${s.label} ${s.fill}`}>{label}</span>
      <Switch id={id} checked={checked} onChange={onChange} label={label} />
    </label>
  );
}
