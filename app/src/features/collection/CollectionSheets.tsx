import { useState } from "react";
import { toast } from "../../components/feedback/Toast";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { Chip } from "../../components/ui/Chip";
import { FieldRow } from "../../components/ui/FieldRow";
import { PriceSource } from "../../components/ui/PriceSource";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { LongList } from "../../components/ui/LongList";
import { Spinner } from "../../components/ui/Spinner";
import { Stepper } from "../../components/ui/Stepper";
import { TextField } from "../../components/ui/TextField";
import { formatPrice } from "../../lib/formatPrice";
import {
  addCopies,
  editCopies,
  removeWish,
  setQuantity,
  setWishQuantity,
  type Condition,
  type CopyGroup,
  type Finish,
  type WishEntry,
} from "../../services/omiku/collection";
import type { Card } from "../../services/scryfall";
import { PrintRow } from "../cards/PrintRow";
import { useCard, usePrints } from "../cards/useCard";
import { save } from "./data";
import { setSheet, useOpenSheet } from "./sheetStore";
import styles from "./CollectionSheets.module.css";

const FINISHES: { label: string; value: Finish }[] = [
  { label: "Normal", value: "nonfoil" },
  { label: "Foil", value: "foil" },
  { label: "Etched", value: "etched" },
];
const CONDITIONS: { label: string; value: Condition }[] = [
  { label: "MT", value: "M" },
  { label: "NM", value: "NM" },
  { label: "EX", value: "EX" },
  { label: "GD", value: "GD" },
  { label: "LP", value: "LP" },
  { label: "PL", value: "PL" },
  { label: "PO", value: "PO" },
];
const MAIN_LANGS = [
  ["it", "Italian"],
  ["en", "English"],
  ["ja", "Japanese"],
] as const;
const OTHER_LANGS = [
  ["de", "German"],
  ["fr", "French"],
  ["es", "Spanish"],
  ["pt", "Portuguese"],
  ["ko", "Korean"],
  ["ru", "Russian"],
  ["zhs", "Chinese (S)"],
  ["zht", "Chinese (T)"],
] as const;

const close = () => setSheet(null);

/** ⧉ Add copy, ⧉ Edit copy and ⧉ Wishlist entry. Mounted once inside the router. */
export function CollectionSheets() {
  const open = useOpenSheet();
  return (
    <>
      <CopySheet key={open?.kind === "add" ? `add:${open.card.id}` : open?.kind === "edit" ? `edit:${open.group.id}` : "copy"} open={open?.kind === "add" || open?.kind === "edit" ? open : null} />
      <WishSheet entry={open?.kind === "wish" ? open.entry : null} />
    </>
  );
}

type CopyOpen = { kind: "add"; card: Card } | { kind: "edit"; group: CopyGroup } | null;

function CopySheet({ open }: { open: CopyOpen }) {
  const group = open?.kind === "edit" ? open.group : null;
  // Edit: the card comes from the saved printing; Add: from the card page or search.
  const loaded = useCard(group?.printingId ?? "");
  const card = open?.kind === "add" ? open.card : group ? loaded.data : undefined;
  return (
    <Sheet
      open={!!open}
      onClose={close}
      closeButton
      title={card?.name ?? group?.name ?? ""}
      subtitle={group ? `${card?.setName ?? group.set.toUpperCase()} · ${group.qty} ${group.qty === 1 ? "copy" : "copies"}` : "Add to collection"}
      media={<Thumb src={card?.image?.small ?? group?.image ?? undefined} />}
    >
      {card ? <CopyForm card={card} group={group} /> : <Loading />}
    </Sheet>
  );
}

function CopyForm({ card, group }: { card: Card; group: CopyGroup | null }) {
  const [print, setPrint] = useState(card);
  const [picking, setPicking] = useState(false);
  const [finish, setFinish] = useState<Finish>(group?.finish ?? (card.finishes.includes("nonfoil") ? "nonfoil" : (card.finishes[0] as Finish)));
  const [condition, setCondition] = useState<Condition>(group?.condition ?? "NM");
  const [lang, setLang] = useState(group?.lang ?? card.lang);
  const [moreLangs, setMoreLangs] = useState(OTHER_LANGS.some(([code]) => code === lang));
  const [qty, setQty] = useState(group?.qty ?? 1);
  const [note, setNote] = useState(group?.note ?? "");
  const [writingNote, setWritingNote] = useState(false);
  const [busy, setBusy] = useState(false);

  if (picking) return <PrintPicker card={print} onPick={(p) => (setPrint(p), setPicking(false))} />;

  const finishes = FINISHES.filter((f) => print.finishes.includes(f.value));
  const submit = async () => {
    setBusy(true);
    const ok = await save(async () => {
      if (!group) return addCopies({ printingId: print.id, qty, lang, finish, condition });
      const changed = print.id !== group.printingId || lang !== group.lang || finish !== group.finish || condition !== group.condition || note !== (group.note ?? "");
      if (qty !== group.qty) await setQuantity(group.id, qty);
      if (changed) await editCopies(group.id, { printingId: print.id, lang, finish, condition, note });
    });
    setBusy(false);
    if (!ok) return;
    close();
    toast({ label: group ? "Changes saved" : qty === 1 ? "Added to collection" : `${qty} copies added`, icon: "check" });
  };
  const remove = async () => {
    if (!group) return;
    setBusy(true);
    const ok = await save(() => setQuantity(group.id, 0));
    setBusy(false);
    if (ok) {
      close();
      toast({ label: "Removed from collection", icon: "trash" });
    }
  };

  return (
    <div className={styles.form}>
      <div className={styles.group}>
        <FieldRow label="Printing" value={`${print.setName} · #${print.number}`} onPress={() => setPicking(true)} />
      </div>
      {finishes.length > 1 && (
        <section className={styles.section}>
          <h3 className="t-subtitle-m">Finish</h3>
          <SegmentedControl label="Finish" options={finishes} value={finish} onChange={setFinish} />
        </section>
      )}
      <section className={styles.section}>
        <h3 className="t-subtitle-m">Condition</h3>
        <div className={styles.chips}>
          {CONDITIONS.map((c) => (
            <Chip key={c.value} label={c.label} selected={condition === c.value} onToggle={() => setCondition(c.value)} />
          ))}
        </div>
      </section>
      <section className={styles.section}>
        <h3 className="t-subtitle-m">Language</h3>
        <div className={styles.chips}>
          {(moreLangs ? [...MAIN_LANGS, ...OTHER_LANGS] : MAIN_LANGS).map(([code, name]) => (
            <Chip key={code} label={name} selected={lang === code} onToggle={() => setLang(code)} />
          ))}
          {!moreLangs && <Chip label="Other…" selected={false} onToggle={() => setMoreLangs(true)} />}
        </div>
      </section>
      <div className={styles.quantity}>
        <div>
          <h3 className="t-subtitle-m">Quantity</h3>
          <p className={`${styles.muted} t-caption`}>Copies with these same details</p>
        </div>
        <Stepper label="Quantity" value={qty} onChange={setQty} min={group ? 0 : 1} />
      </div>
      <div className={styles.group}>
        {/* shortcut: the Deck row (reserve copies for a deck) comes with Decks, step 7. */}
        {writingNote ? (
          <div className={styles.note}>
            <TextField label="Note" value={note} onChange={setNote} placeholder="E.g. worn edge, signed…" />
          </div>
        ) : (
          <FieldRow label="Note" value={note || "Add"} onPress={() => setWritingNote(true)} />
        )}
      </div>
      <div className={styles.footer}>
        {group && (
          <Button variant="danger" icon="trash" className={styles.hug} onPress={remove} state={busy ? "disabled" : "default"}>
            Delete
          </Button>
        )}
        <Button onPress={submit} state={busy ? "loading" : "default"}>
          {group ? "Save changes" : qty > 1 ? `Add ${qty} copies` : "Add to collection"}
        </Button>
      </div>
    </div>
  );
}

/** Pick another printing of the same card (inside the sheet). */
function PrintPicker({ card, onPick }: { card: Card; onPick: (c: Card) => void }) {
  const prints = usePrints(card);
  if (prints.isPending) return <Loading />;
  if (prints.isError) return <p className={`${styles.muted} t-body-s`}>Couldn't load the printings. Try again.</p>;
  return (
    <div className={styles.picker}>
      <LongList name="print-picker" items={prints.data}>
        {(p) => <PrintRow key={p.id} print={p} current={p.id === card.id} onPress={() => onPick(p)} />}
      </LongList>
    </div>
  );
}

function WishSheet({ entry }: { entry: WishEntry | null }) {
  return (
    <Sheet
      open={!!entry}
      onClose={close}
      closeButton
      title={entry?.name ?? ""}
      subtitle={entry ? `On your wishlist · ${formatPrice(entry.priceEur)} now` : undefined}
      media={<Thumb src={entry?.image ?? undefined} />}
    >
      {entry && <WishForm key={entry.id} entry={entry} />}
    </Sheet>
  );
}

function WishForm({ entry }: { entry: WishEntry }) {
  const [qty, setQty] = useState(entry.qtyWanted);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, label: string) => {
    setBusy(true);
    const ok = await save(action);
    setBusy(false);
    if (ok) {
      close();
      toast({ label, icon: "star" });
    }
  };
  return (
    <div className={styles.form}>
      <div className={styles.source}>
        <PriceSource />
      </div>
      <section className={styles.section}>
        <h3 className="t-subtitle-m">How many you want</h3>
        <Stepper label="How many you want" value={qty} onChange={setQty} min={1} />
      </section>
      <div className={styles.footer}>
        <Button variant="danger" icon="trash" className={styles.hug} state={busy ? "disabled" : "default"} onPress={() => run(() => removeWish(entry.id), "Removed from wishlist")}>
          Remove
        </Button>
        <Button state={busy ? "loading" : "default"} onPress={() => run(() => setWishQuantity(entry.id, qty), "Wishlist updated")}>
          Save
        </Button>
      </div>
    </div>
  );
}

function Thumb({ src }: { src?: string }) {
  return src ? <img className={styles.thumb} src={src} alt="" /> : <span className={styles.thumb} />;
}

function Loading() {
  return (
    <div className={styles.loading} role="status" aria-label="Loading">
      <Spinner />
    </div>
  );
}
