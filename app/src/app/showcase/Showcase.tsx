// Component gallery for checking the design system against Figma. Not part of the launch build:
// routes.tsx only loads it in development or when VITE_SHOWCASE=1 (test links).
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "../../components/icons/Icon";
import { PageHeader } from "../../components/layout/PageHeader";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { ActionBar } from "../../components/layout/ActionBar";
import { toast } from "../../components/feedback/Toast";
import { ManaSymbol, type ManaColor, type ManaSymbolValue } from "../../components/mana/ManaSymbol";
import { ColorBadge } from "../../components/mana/ColorBadge";
import { ManaFilters } from "../../components/mana/ManaFilter";
import { IconButton } from "../../components/ui/IconButton";
import { BadgeButton } from "../../components/ui/BadgeButton";
import { FilterButton } from "../../components/ui/FilterButton";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Chip } from "../../components/ui/Chip";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { SectionTabs } from "../../components/ui/SectionTabs";
import { PillTabs } from "../../components/ui/PillTabs";
import { FieldRow } from "../../components/ui/FieldRow";
import { ToggleRow } from "../../components/ui/ToggleRow";
import { DetailRow } from "../../components/ui/DetailRow";
import { LinkRow } from "../../components/ui/LinkRow";
import { InfoRow } from "../../components/ui/InfoRow";
import { TextField } from "../../components/ui/TextField";
import { SearchField } from "../../components/ui/SearchField";
import { Stepper } from "../../components/ui/Stepper";
import { StatTile } from "../../components/ui/StatTile";
import { PriceTag } from "../../components/ui/PriceTag";
import { PageDots } from "../../components/ui/PageDots";
import { Avatar } from "../../components/ui/Avatar";
import { UsageMeter, ProgressSummary, SummaryCard } from "../../components/ui/Meters";
import { EmptyState } from "../../components/ui/EmptyState";
import { DropdownPill, QuickAction, TextLink, SectionHeader, ArtCredits } from "../../components/ui/Small";
import { Menu, MenuItem } from "../../components/ui/Menu";
import { PriceSource } from "../../components/ui/PriceSource";
import { AddSheet } from "../../features/add/AddSheet";
import { Screen } from "../layouts/Screen";
import styles from "./Showcase.module.css";

const icons: IconName[] = [
  "alert", "back", "check", "chevron", "chevron-down", "close", "crown", "deck", "deck-box", "collection", "download", "external",
  "filter", "grid", "star", "star-filled", "home", "list", "minus", "more", "plus", "refresh", "scan", "search", "sort", "swap",
  "trash", "user", "edit", "copy", "share", "camera", "people", "dice", "like", "comment", "flash", "settings", "pin", "qr",
  "music", "music-off", "sound", "sound-off",
];
const mana: ManaSymbolValue[] = ["W", "U", "B", "R", "G", "C", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.block}>
      <h2 className={`${styles.blockTitle} t-caption`}>{title}</h2>
      {children}
    </section>
  );
}

export function Showcase() {
  const [view, setView] = useState<"cards" | "wishlist">("cards");
  const [tab, setTab] = useState<"card" | "printings" | "decks">("card");
  const [pill, setPill] = useState<"all" | "creatures" | "lands">("all");
  const [chips, setChips] = useState<string[]>(["Rare"]);
  const [colors, setColors] = useState<ManaColor[]>(["U"]);
  const [on, setOn] = useState(true);
  const [qty, setQty] = useState(2);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState(false);
  const [menu, setMenu] = useState(false);

  return (
    <Screen>
      <div className={styles.page}>
        <PageHeader
          title="Components"
          subtitle="Omiku design system, from Figma"
          actions={
            <>
              <IconButton icon="plus" label="Add" onPress={() => setSheet(true)} />
              <IconButton icon="more" label="More" onPress={() => setMenu((m) => !m)} expanded={menu} />
            </>
          }
        />
        {menu && (
          <div className={styles.menuSpot}>
            <Menu label="Collection" onClose={() => setMenu(false)}>
              <MenuItem icon="refresh" title="Update prices" subtitle="Cardmarket, in euros" onSelect={() => setMenu(false)} />
              <MenuItem icon="download" title="Export list" onSelect={() => setMenu(false)} />
              <MenuItem icon="trash" title="Delete" destructive onSelect={() => setMenu(false)} />
            </Menu>
          </div>
        )}

        <Block title="Icons">
          <div className={styles.wrap}>
            {icons.map((i) => (
              <span key={i} className={styles.iconCell} title={i}>
                <Icon name={i} />
              </span>
            ))}
          </div>
        </Block>

        <Block title="Mana">
          <div className={styles.wrap}>
            {mana.map((m) => (
              <ManaSymbol key={m} symbol={m} />
            ))}
          </div>
          <div className={styles.wrap}>
            {(["W", "U", "B", "R", "G", "C"] as ManaColor[]).map((c) => (
              <ColorBadge key={c} color={c} />
            ))}
          </div>
          <ManaFilters selected={colors} onToggle={(c) => setColors((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))} />
        </Block>

        <Block title="Icon buttons">
          <div className={styles.wrap}>
            <IconButton icon="plus" label="Add" />
            <IconButton icon="plus" label="Add" variant="solid" />
            <IconButton icon="plus" label="Add" variant="accent" />
            <BadgeButton icon="swap" label="Exchanges" count={2} />
            <BadgeButton icon="swap" label="Exchanges" count={12} />
            <FilterButton count={2} />
          </div>
        </Block>

        <Block title="Buttons">
          <Button icon="plus" onPress={() => toast({ label: "Added to deck", icon: "deck-box" })}>
            Add to a deck
          </Button>
          <Button state="loading">Add to a deck</Button>
          <Button state="disabled">Add to a deck</Button>
          <div className={styles.row2}>
            <Button variant="secondary" icon="swap">
              Change printing
            </Button>
            <Button variant="danger" icon="trash">
              Delete
            </Button>
          </div>
        </Block>

        <Block title="Toasts">
          <div className={styles.wrap}>
            <Button variant="secondary" onPress={() => toast({ label: "Added to wishlist", icon: "star" })}>
              Wishlist
            </Button>
            <Button variant="secondary" onPress={() => toast({ label: "Removed from wishlist", icon: "star", action: { label: "Undo", onPress: () => toast({ label: "Back on your wishlist", icon: "star" }) } })}>
              With undo
            </Button>
          </div>
        </Block>

        <Block title="Badges and chips">
          <div className={styles.wrap}>
            <Badge label="Bracket 3" />
            <Badge label="Owned" tone="accent" />
            <Badge label="Your turn" tone="solid" />
            <Badge label="Missing" tone="warning" />
            <Badge label="Waiting" tone="muted" />
          </div>
          <div className={styles.wrap}>
            {["Rare", "Mythic", "Foil", "Near mint"].map((c) => (
              <Chip key={c} label={c} selected={chips.includes(c)} onToggle={() => setChips((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))} />
            ))}
          </div>
        </Block>

        <Block title="Tabs">
          <SegmentedControl label="View" options={[{ label: "My cards", value: "cards" }, { label: "Wishlist", value: "wishlist" }]} value={view} onChange={setView} />
          <SectionTabs label="Card" tabs={[{ label: "Card", value: "card" }, { label: "Printings", value: "printings" }, { label: "In decks", value: "decks" }]} value={tab} onChange={setTab} />
          <PillTabs label="Type" options={[{ label: "All", value: "all" }, { label: "Creatures", value: "creatures" }, { label: "Lands", value: "lands" }]} value={pill} onChange={setPill} />
        </Block>

        <Block title="Rows">
          <div className={styles.group}>
            <FieldRow label="Printing" value="Commander 2018 · #52" onPress={() => {}} />
            <ToggleRow label="Sounds" checked={on} onChange={setOn} />
            <FieldRow label="Delete profile" destructive onPress={() => {}} />
          </div>
          <div className={styles.group}>
            <LinkRow icon="people" title="14 friends" subtitle="Kevin and Mara changed a deck today" href="/friends" />
            <InfoRow icon="scan" title="Scan your cards" subtitle="Your collection, with prices" />
          </div>
          <div>
            <DetailRow label="Type" value="Legendary Creature — Human Ninja" />
            <DetailRow label="Artist" value="Yongjae Choi" onPress={() => {}} />
          </div>
        </Block>

        <Block title="Fields">
          <SearchField value={query} onChange={setQuery} placeholder="Filter your cards" />
          <TextField label="Note" value={text} onChange={setText} placeholder="E.g. worn edge, signed…" />
          <TextField label="Email" value="kevin@" onChange={() => {}} error="Check the email address." />
          <div className={styles.wrap}>
            <Stepper label="Copies" value={qty} onChange={setQty} />
            <Stepper label="Copies" value={qty} onChange={setQty} size="compact" />
            <DropdownPill label="Collection" onPress={() => {}} />
          </div>
        </Block>

        <Block title="Numbers">
          <div className={styles.row3}>
            <StatTile value={386} label="Copies" />
            <StatTile value="€214" label="Value" />
            <StatTile value={7} label="Decks" onPress={() => {}} />
          </div>
          <div className={styles.wrap}>
            <PriceTag amount={4.2} />
            <PriceTag amount={null} />
            <PriceSource />
            <PageDots count={3} active={qty % 3} />
            <Avatar name="Kevin" size={20} />
            <Avatar name="Kevin" size={32} />
            <Avatar name="Kevin" />
            <Avatar name="Mara" size={64} />
          </div>
          <UsageMeter label="Decks" used={7} limit={10} />
          <ProgressSummary title="You own 88 of 100 cards" value={0.88} meta="12 missing · €46.20" priceSource />
          <SummaryCard title="97 recognized" meta="3 to check · €212.40 · adding to Collection" />
        </Block>

        <Block title="Sheet tiles and quick actions">
          <div className={styles.wrap}>
            <QuickAction icon="search" label="Look up" onPress={() => {}} />
            <QuickAction icon="music" label="Music" onPress={() => {}} selected />
            <QuickAction icon="people" label="Players" onPress={() => {}} />
          </div>
          <SectionHeader title="Your decks" linkLabel="See all" onLink={() => {}} />
          <TextLink onPress={() => {}}>Forgot password?</TextLink>
        </Block>

        <EmptyState
          icon="collection"
          title="Your binder is empty"
          text="Scan your first card or import a list from Moxfield."
          primary={{ label: "Scan cards", onPress: () => setSheet(true) }}
          secondary={{ label: "Import a list", onPress: () => {} }}
        />

        <ArtCredits credits={[{ artist: "Yongjae Choi", card: "Yuriko, the Tiger’s Shadow" }]} />
      </div>
      <AddSheet open={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}

/** Pushed-screen demo: floating Detail Header and the fixed Action Bar. */
export function ShowcaseDetail() {
  const [wished, setWished] = useState(false);
  return (
    <Screen>
      <DetailHeader parent="/components" action={<IconButton icon="more" label="More" />} />
      <div className={styles.page}>
        <h1 className="t-title-l">Yuriko</h1>
        <p className="t-body-m">Detail header floats on top; the action bar stays at the bottom.</p>
        {Array.from({ length: 12 }, (_, i) => (
          <DetailRow key={i} label={`Row ${i + 1}`} value="Scroll to see the glass" />
        ))}
      </div>
      <ActionBar
        side={{ icon: wished ? "star-filled" : "star", label: "Wishlist", onPress: () => setWished((w) => !w), active: wished }}
        primary={{ label: "Add to a deck", icon: "plus", onPress: () => toast({ label: "Added to deck", icon: "deck-box" }) }}
      />
    </Screen>
  );
}
