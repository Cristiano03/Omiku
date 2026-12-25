import { Link, useLocation } from "react-router";
import { useAccount } from "../../features/auth/account";
import { useProfile } from "../../features/profile/data";
import { DESKTOP, useWide } from "../../lib/useWide";
import { Icon, type IconName } from "../icons/Icon";
import { Avatar } from "../ui/Avatar";
import { Logo } from "../ui/Logo";
import styles from "./SideRail.module.css";

type Row = { to: string; label: string; icon: IconName; match: (path: string) => boolean };
const MAIN: Row[] = [
  { to: "/", label: "Home", icon: "home", match: (p) => p === "/" },
  { to: "/collection", label: "Collection", icon: "collection", match: (p) => p.startsWith("/collection") },
  { to: "/decks", label: "Decks", icon: "deck-box", match: (p) => p.startsWith("/deck") },
  { to: "/friends", label: "Friends", icon: "people", match: (p) => p.startsWith("/friends") || p.startsWith("/u/") },
];
const TOOLS: Row[] = [
  { to: "/search", label: "Search", icon: "search", match: (p) => p.startsWith("/search") },
  { to: "/scan", label: "Scan", icon: "scan", match: (p) => p.startsWith("/scan") },
  { to: "/play", label: "Play", icon: "dice", match: (p) => p.startsWith("/play") },
];

/** Side Rail (≥ 600 px, HANDOFF › Navigation): logo, the four places, Search · Scan (not on desktop) · Play, the profile at the bottom. */
export function SideRail() {
  const { pathname } = useLocation();
  const account = useAccount();
  const profile = useProfile();
  const desktop = useWide(DESKTOP); // no Scan on desktop
  const row = (r: Row) => (
    <Link key={r.to} to={r.to} className={`${styles.row} t-body-m`} aria-current={r.match(pathname) ? "page" : undefined}>
      <Icon name={r.icon} className={styles.icon} />
      {r.label}
    </Link>
  );
  const name = profile.data?.displayName || (account.status === "account" ? "Profile" : "Log in");
  return (
    <nav className={styles.rail} aria-label="Main">
      <Link to="/" className={styles.logo} aria-label="Omiku home">
        <Logo />
      </Link>
      <div className={styles.rows}>{MAIN.map(row)}</div>
      <hr className={styles.divider} />
      <div className={styles.rows}>{TOOLS.filter((r) => !desktop || r.to !== "/scan").map(row)}</div>
      <Link to={account.status === "account" ? "/me" : "/welcome"} className={`${styles.row} ${styles.profile} t-body-m`} aria-current={pathname.startsWith("/me") || pathname.startsWith("/settings") ? "page" : undefined}>
        <Avatar name={name} size={32} />
        {name}
      </Link>
    </nav>
  );
}
