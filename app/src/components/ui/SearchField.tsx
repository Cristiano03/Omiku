import { Icon } from "../icons/Icon";
import styles from "./fields.module.css";

type SearchFieldProps = { value: string; onChange: (value: string) => void; placeholder: string; onFocus?: () => void };

/** Search input with the search icon. Debounce queries in the hook, not here. */
export function SearchField({ value, onChange, placeholder, onFocus }: SearchFieldProps) {
  return (
    <label className={`${styles.field} ${styles.search}`}>
      <Icon name="search" className={styles.searchIcon} />
      <input
        type="search"
        className="t-body-m"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
