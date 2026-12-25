import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { duration, ease } from "../../design/motion";
import { Icon, type IconName } from "../icons/Icon";
import styles from "./Menu.module.css";

/** Popover menu list. Focuses the first item, closes on choice and Escape, arrow keys move between items. */
export function Menu({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus({ preventScroll: true });
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else return;
    e.preventDefault();
  };
  return (
    <div ref={ref} role="menu" tabIndex={-1} aria-label={label} className={`${styles.menu} glass`} onKeyDown={onKeyDown} onClick={onClose}>
      {children}
    </div>
  );
}

const BORDER = 2; // 1 px each side of the panel
type Size = { width: number; height: number };
type PopMenuProps = { label: string; trigger: ReactNode; align?: "right" | "center"; onOpenChange?: (open: boolean) => void; children: ReactNode };

/** A button (trigger, without its own handler) whose box grows into its menu and shrinks back on choice, tap outside or Escape. A new page starts closed. */
export function PopMenu({ label, trigger, align = "right", onOpenChange, children }: PopMenuProps) {
  const root = useRef<HTMLSpanElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<Size | null>(null); // size of the button; set while the box is on screen, closing included
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const close = () => setOpen(false);
  useEffect(() => onOpenChange?.(open), [open, onOpenChange]);
  // The backdrop only covers its own pane: this closes the menu from the rest of the screen.
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  // Grow to the measured list, or shrink back to the button and unmount.
  useEffect(() => {
    if (!from || !panel.current || !list.current) return;
    const to = open ? { width: list.current.offsetWidth + BORDER, height: list.current.offsetHeight + BORDER } : from;
    const fade = animate(list.current, { opacity: open ? 1 : 0 }, { duration: reduced ? 0 : duration.fast });
    const size = animate(panel.current, to, {
      duration: reduced ? 0 : duration.base,
      ease: ease.enter,
      onComplete: () => {
        if (open) return;
        const hadFocus = root.current?.contains(document.activeElement);
        setFrom(null);
        if (hadFocus) face.current?.querySelector("button")?.focus();
      },
    });
    return () => {
      fade.stop();
      size.stop();
    };
  }, [open, from, reduced]);
  return (
    <span ref={root} className={styles.pop}>
      <motion.span
        ref={face}
        className={styles.face}
        inert={open}
        initial={false}
        animate={{ opacity: open ? 0 : 1 }}
        transition={{ duration: duration.fast }}
        onClick={(e) => {
          setFrom({ width: e.currentTarget.offsetWidth, height: e.currentTarget.offsetHeight });
          setOpen(true);
        }}
      >
        {trigger}
      </motion.span>
      {open && <button type="button" tabIndex={-1} className={styles.backdrop} aria-label="Close menu" onClick={close} />}
      {from && (
        <div ref={panel} className={`${styles.panel} ${styles[align]} glass`} style={from}>
          <div ref={list} className={styles.list}>
            <Menu label={label} onClose={close}>
              {children}
            </Menu>
          </div>
        </div>
      )}
    </span>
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
