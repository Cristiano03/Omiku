import { useEffect, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "../icons/Icon";
import styles from "./Menu.module.css";

/** Popover menu list. Focuses the first item, closes on Escape, arrow keys move between items. */
export function Menu({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else return;
    e.preventDefault();
  };
  return (
    <div ref={ref} role="menu" tabIndex={-1} aria-label={label} className={`${styles.menu} glass`} onKeyDown={onKeyDown}>
      {children}
    </div>
  );
}

type MenuItemProps = { icon: IconName; title: string; subtitle?: string; selected?: boolean; destructive?: boolean; onSelect: () => void };

export function MenuItem({ icon, title, subtitle, selected, destructive, onSelect }: MenuItemProps) {
  return (
    <button
      type="button"
      role={selected === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={selected}
      className={`${styles.item} ${destructive ? styles.danger : ""}`}
      onClick={onSelect}
    >
      <Icon name={icon} className={styles.icon} />
      <span className={styles.info}>
        <span className="t-body-m">{title}</span>
        {subtitle && <span className={`${styles.sub} t-caption`}>{subtitle}</span>}
      </span>
      {selected && <Icon name="check" className={styles.icon} />}
    </button>
  );
}
