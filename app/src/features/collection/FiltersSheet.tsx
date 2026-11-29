import { useState } from "react";
import { Sheet } from "../../components/layout/Sheet";
import { ManaFilters } from "../../components/mana/ManaFilter";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { DEFAULT_FILTERS, activeFilters, type Filters, type SortKey } from "./model";
import styles from "./FiltersSheet.module.css";

const RARITIES = [
  ["common", "Common"],
  ["uncommon", "Uncommon"],
  ["rare", "Rare"],
  ["mythic", "Mythic"],
] as const;
const SORTS: { key: SortKey; label: string; wishlist: boolean }[] = [
  { key: "price", label: "Price", wishlist: true },
  { key: "name", label: "Name", wishlist: true },
  { key: "added", label: "Date added", wishlist: true },
  { key: "mana", label: "Mana cost", wishlist: false },
  { key: "copies", label: "Number of copies", wishlist: false },
];
const toggle = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

type Props = {
  open: boolean;
  onClose: () => void;
  filters: Filters;
  wishlist: boolean;
  /** How many cards the draft filters would show. */
  count: (f: Filters) => number;
  onApply: (f: Filters) => void;
};

/** ⧉ Filters and sorting. Changes stay a draft until "Show N cards". */
export function FiltersSheet({ open, onClose, filters, wishlist, count, onApply }: Props) {
  return (
    <Sheet open={open} onClose={onClose} closeButton title="Filters and sorting" subtitle={`${activeFilters(filters)} active filters`}>
      <Draft key={String(open)} filters={filters} wishlist={wishlist} count={count} onApply={(f) => (onApply(f), onClose())} />
    </Sheet>
  );
}

function Draft({ filters, wishlist, count, onApply }: Omit<Props, "open" | "onClose">) {
  const [f, setF] = useState(filters);
  const set = (patch: Partial<Filters>) => setF({ ...f, ...patch });
  const n = count(f);
  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h3 className="t-subtitle-m">Color identity</h3>
        <ManaFilters selected={f.colors} onToggle={(c) => set({ colors: toggle(f.colors, c) })} />
        <SegmentedControl
          label="Color match"
          options={[
            { label: "Include", value: "include" },
            { label: "Playable in deck", value: "playable" },
          ]}
          value={f.colorMode}
          onChange={(colorMode) => set({ colorMode })}
        />
        <p className={`${styles.help} t-caption`}>
          <b>Include:</b> all chosen colors, possibly with others.
          <br />
          <b>Playable:</b> fit the color identity, colorless included.
        </p>
      </section>
      {!wishlist && (
        <>
          <section className={styles.section}>
            <h3 className="t-subtitle-m">Rarity</h3>
            <div className={styles.chips}>
              {RARITIES.map(([key, label]) => (
                <Chip key={key} label={label} selected={f.rarities.includes(key)} onToggle={() => set({ rarities: toggle(f.rarities, key) })} />
              ))}
            </div>
          </section>
          <section className={styles.section}>
            <h3 className="t-subtitle-m">Copy status</h3>
            <SegmentedControl
              label="Copy status"
              options={[
                { label: "All", value: "all" },
                { label: "Available", value: "available" },
                { label: "In decks", value: "decks" },
              ]}
              value={f.status}
              onChange={(status) => set({ status })}
            />
            <div className={styles.chips}>
              <Chip label="More than one copy" selected={f.multiple} onToggle={() => set({ multiple: !f.multiple })} />
              <Chip label="Foil only" selected={f.foilOnly} onToggle={() => set({ foilOnly: !f.foilOnly })} />
            </div>
          </section>
        </>
      )}
      <section className={styles.section}>
        <h3 className="t-subtitle-m">Sort by</h3>
        <div className={styles.chips}>
          {SORTS.filter((s) => !wishlist || s.wishlist).map((s) => (
            <Chip key={s.key} label={s.label} selected={f.sort === s.key} onToggle={() => set({ sort: s.key })} />
          ))}
        </div>
        <SegmentedControl
          label="Order"
          options={[
            { label: "Highest first", value: "desc" },
            { label: "Lowest first", value: "asc" },
          ]}
          value={f.dir}
          onChange={(dir) => set({ dir })}
        />
      </section>
      <div className={styles.footer}>
        <Button variant="secondary" onPress={() => setF({ ...DEFAULT_FILTERS, text: f.text })}>
          Reset
        </Button>
        <Button onPress={() => onApply(f)}>{`Show ${n} ${n === 1 ? "card" : "cards"}`}</Button>
      </div>
    </div>
  );
}
