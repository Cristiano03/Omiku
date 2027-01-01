import type { ReactNode } from "react";
import { Icon } from "../../components/icons/Icon";
import { ManaSymbol, parseManaCost } from "../../components/mana/ManaSymbol";
import type { DeckSummary } from "../../services/omiku/decks";
import { DeckBox } from "./DeckBox";
import { CardThumb } from "../cards/cardStack";
import styles from "./Rows.module.css";

/** DeckBuild Row / Deck Edit Row: thumb, name, mana cost · type, a detail line, an optional control on the right. */
export function CardRow(p: { id?: string | null; image: string | null; name: string; manaCost: string; typeLine: string; detail?: string; onOpen?: () => void; right?: ReactNode }) {
  const body = (
    <>
      <CardThumb id={p.id ?? null} image={p.image} className={styles.thumb} loading="lazy" />
      <span className={styles.info}>
        <span className={`${styles.name} t-body-m`}>{p.name}</span>
        <span className={`${styles.meta} t-caption`}>
          {parseManaCost(p.manaCost).map((s, i) => (
            <ManaSymbol key={i} symbol={s} size={12} />
          ))}
          <span className={styles.ellipsis}>{p.manaCost ? "· " : ""}{p.typeLine.split(" // ")[0]}</span>
        </span>
        {p.detail && <span className={`${styles.detail} t-caption`}>{p.detail}</span>}
      </span>
    </>
  );
  return (
    <div className={styles.row}>
      {p.onOpen ? (
        <button type="button" className={styles.open} onClick={p.onOpen}>
          {body}
        </button>
      ) : (
        <span className={styles.open}>{body}</span>
      )}
      {p.right && <span className={styles.right}>{p.right}</span>}
    </div>
  );
}

/** Deck Row: small box, name, one line, chevron. */
export function DeckRow({ deck, subtitle, detail, onPress }: { deck: DeckSummary; subtitle: string; detail?: string; onPress?: () => void }) {
  return (
    <button type="button" className={styles.deck} onClick={onPress} disabled={!onPress}>
      <span className={styles.box}>
        <DeckBox deck={deck} />
      </span>
      <span className={styles.info}>
        <span className={`${styles.name} t-title-s`}>{deck.name}</span>
        <span className={`${styles.detail} t-body-s`}>{subtitle}</span>
        {detail && <span className={`${styles.faint} t-caption`}>{detail}</span>}
      </span>
      {onPress && <Icon name="chevron" className={styles.chevron} />}
    </button>
  );
}

/** Small square − / + of Deck Edit Row. */
export function RowButton({ icon, label, onPress, disabled }: { icon: "minus" | "plus"; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={styles.minus} aria-label={label} onClick={onPress} disabled={disabled}>
      <Icon name={icon} />
    </button>
  );
}
