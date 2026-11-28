import { Link } from "react-router";
import { Icon, type IconName } from "../icons/Icon";
import { ActionButton } from "../../features/add/ActionButton";
import styles from "./BottomNav.module.css";

export type NavTab = "home" | "collection" | "decks" | "friends";

const tabs: { id: NavTab; label: string; icon: IconName; to: string }[] = [
  { id: "home", label: "Home", icon: "home", to: "/" },
  { id: "collection", label: "Collection", icon: "collection", to: "/collection" },
  { id: "decks", label: "Decks", icon: "deck-box", to: "/decks" },
  { id: "friends", label: "Friends", icon: "people", to: "/friends" },
];

type BottomNavProps = {
  active: NavTab | "none";
  fanOpen: boolean;
  onToggleFan: () => void;
};

/** Phone tab bar (< 600 px): four tabs and the Action Button in the notch. Tab change is instant. */
export function BottomNav({ active, fanOpen, onToggleFan }: BottomNavProps) {
  const link = (t: (typeof tabs)[number]) => (
    <Link
      key={t.id}
      to={t.to}
      className={styles.tab}
      aria-current={active === t.id ? "page" : undefined}
    >
      <Icon name={t.icon} className={styles.icon} />
      <span className="t-micro">{t.label}</span>
    </Link>
  );

  return (
    <nav className={styles.nav} aria-label="Main">
      {tabs.slice(0, 2).map(link)}
      <div className={styles.actionSlot}>
        <Notch />
        <div className={styles.action}>
          <ActionButton open={fanOpen} onToggle={onToggleFan} />
        </div>
      </div>
      {tabs.slice(2).map(link)}
    </nav>
  );
}

// The notch is one SVG: fill bg/nav, 1px border/subtle line, 3 px fillets where it meets the bar (Figma Nav › Notch).
function Notch() {
  const d = "C3.04 14.5 4.006 13.961 4.553 13.076C9.38 5.259 17.912.5 27.1.5H47.1C56.288.5 64.82 5.259 69.647 13.076C70.194 13.961 71.159 14.5 72.2 14.5";
  return (
    <svg className={styles.notch} viewBox="0 0 74.2 15" aria-hidden="true" focusable="false">
      <path className={styles.notchFill} d={`M0 15V14.5H2${d}H74.2V15Z`} />
      <path className={styles.notchLine} d={`M0 14.5H2${d}H74.2`} />
    </svg>
  );
}
