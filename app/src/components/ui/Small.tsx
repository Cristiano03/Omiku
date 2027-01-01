import type { ReactNode } from "react";
import { Link } from "react-router";
import { Icon, type IconName } from "../icons/Icon";
import { IconButton } from "./IconButton";
import s from "./small.module.css";

/** Glass pill that opens a menu (scan destination). */
export function DropdownPill({ label, onPress, expanded, plain }: { label: string; onPress?: () => void; expanded?: boolean; plain?: boolean }) {
  return (
    <button type="button" className={plain ? `${s.pill} ${s.plain} t-body-s` : `${s.pill} t-body-m`} aria-haspopup="menu" aria-expanded={expanded} onClick={onPress}>
      {label}
      <Icon name="chevron-down" className={s.chevron} />
    </button>
  );
}

/** Big action at the top of a sheet: Icon Button + one-word label. */
export function QuickAction({ icon, label, onPress, selected }: { icon: IconName; label: string; onPress: () => void; selected?: boolean }) {
  return (
    <div className={s.quick}>
      <IconButton icon={icon} label={label} variant={selected ? "accent" : "glass"} onPress={onPress} pressed={selected} />
      <span className={`${s.quickLabel} t-caption`} aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

/** Low-emphasis text action ("Forgot password?"). A real link or button; underline only on keyboard focus. */
export function TextLink({ children, href, onPress }: { children: ReactNode; href?: string; onPress?: () => void }) {
  return href ? (
    <Link to={href} className={`${s.textLink} t-body-s`}>
      {children}
    </Link>
  ) : (
    <button type="button" className={`${s.textLink} t-body-s`} onClick={onPress}>
      {children}
    </button>
  );
}

/** Section title with an optional trailing link (See all). */
export function SectionHeader({ title, linkLabel, onLink }: { title: string; linkLabel?: string; onLink?: () => void }) {
  return (
    <div className={s.section}>
      <h2 className="t-title-s">{title}</h2>
      {linkLabel && (
        <button type="button" className={`${s.sectionLink} t-body-s`} onClick={onLink}>
          {linkLabel}
        </button>
      )}
    </div>
  );
}

export type Credit = { artist: string; card: string };

/** Art credits: one entry per artwork shown, in on-screen order, then the WotC notice. Last block of the content. */
export function ArtCredits({ credits }: { credits: Credit[] }) {
  if (credits.length === 0) return null;
  const list = credits.map((c) => `${c.artist} (${c.card})`).join(" · ");
  return <p className={`${s.credits} t-micro-xs`}>Art: {list} · Card art © Wizards of the Coast.</p>;
}
