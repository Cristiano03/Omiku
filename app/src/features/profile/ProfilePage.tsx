import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { myLastGame } from "../../services/omiku/games";
import { accountId } from "../auth/account";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Avatar } from "../../components/ui/Avatar";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { FieldRow } from "../../components/ui/FieldRow";
import { IconButton } from "../../components/ui/IconButton";
import { Spinner } from "../../components/ui/Spinner";
import { userMessage } from "../../services/errors";
import { useCard } from "../cards/useCard";
import { useCollection } from "../collection";
import { ArtistCredits } from "../decks/ArtistCredits";
import { useDecks } from "../decks/data";
import { colorNames } from "../decks/deckStats";
import { DeckLink } from "../decks/DeckBox";
import { DeckCounts } from "../friends/Social";
import { useProfile } from "./data";
import styles from "./Profile.module.css";

const FINISH = { nonfoil: "", foil: "Foil", etched: "Etched" } as const;

/** Profile (/me): who you are, your pet card, decks in the spotlight, the rest of your decks. */
export function ProfilePage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const decks = useDecks();
  const collection = useCollection();
  const pet = useCard(profile.data?.petPrintingId ?? "");
  const last = useQuery({ queryKey: ["lastGame", accountId()], queryFn: myLastGame, enabled: !!accountId(), staleTime: 60_000 });
  const header = <DetailHeader parent="/" action={<IconButton icon="settings" label="Settings" onPress={() => navigate("/settings")} />} />;

  if (profile.isPending)
    return (
      <Screen>
        {header}
        <div className={styles.loading} role="status" aria-label="Loading profile">
          <Spinner />
        </div>
      </Screen>
    );
  if (profile.isError)
    return (
      <Screen>
        {header}
        <EmptyState icon="alert" title="Can't open your profile" text={userMessage(profile.error)} primary={{ label: "Try again", onPress: () => profile.refetch() }} />
      </Screen>
    );

  const p = profile.data;
  const all = (decks.data ?? []).filter((d) => !d.archived);
  const spotlight = p.spotlight.map((id) => all.find((d) => d.id === id)).filter((d): d is NonNullable<typeof d> => !!d);
  const shown = spotlight.length ? spotlight : all.slice(0, 3);
  const more = all.filter((d) => !shown.includes(d));
  const copies = (collection.data ?? []).reduce((n, g) => n + g.qty, 0);
  const petCopy = pet.data && (collection.data ?? []).find((g) => g.printingId === pet.data.id);

  return (
    <Screen>
      {header}
      <div className={styles.page}>
        <PageHeader title="Profile" />
        <section className={styles.card} data-theme={p.cardColor ?? undefined}>
          <div className={styles.who}>
            <Avatar name={p.displayName || "?"} size={64} />
            <div className={styles.names}>
              <span className="t-title-m">{p.displayName || "Your name"}</span>
              <span className={`${styles.soft} t-body-s`}>{[p.username && `@${p.username}`, p.colors.length > 0 && colorNames(p.colors)].filter(Boolean).join(" · ")}</span>
            </div>
          </div>
          <div className={styles.stats}>
            <Stat value={all.length} label="Decks" />
            <Stat value={copies} label="Cards" />
            {/* shortcut: Friends count comes with Friends (step 11). */}
            <Stat value={0} label="Friends" />
          </div>
          {p.bio && <p className="t-body-m">{p.bio}</p>}
          <Button variant="secondary" icon="edit" className={styles.glassButton} onPress={() => navigate("/me/edit")}>
            Edit profile
          </Button>
        </section>

        {pet.data && (
          <Link to={`/card/${pet.data.id}`} className={styles.pet}>
            {pet.data.image && <img src={pet.data.image.normal} alt="" className={styles.petImage} />}
            <span className={styles.petText}>
              <span className={`${styles.muted} t-caption`}>Pet card</span>
              <span className="t-title-s">{pet.data.name}</span>
              <span className={`${styles.muted} t-body-s`}>{[pet.data.setName, petCopy && FINISH[petCopy.finish]].filter(Boolean).join(" · ")}</span>
              {p.petNote && <span className="t-body-s">{p.petNote}</span>}
            </span>
          </Link>
        )}

        {shown.length > 0 && (
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>Spotlight</h2>
            <div className={styles.shelf}>
              {shown.map((d) => (
                <span key={d.id} className={styles.big}>
                  <DeckLink deck={d} slot="profile" />
                  <DeckCounts deckId={d.id} />
                </span>
              ))}
            </div>
          </section>
        )}
        {more.length > 0 && (
          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>More decks · {more.length}</h2>
            <div className={styles.shelf}>
              {more.map((d) => (
                <span key={d.id} className={styles.small}>
                  <DeckLink deck={d} slot="profile" />
                  <DeckCounts deckId={d.id} />
                </span>
              ))}
            </div>
          </section>
        )}

        <div className={styles.group}>
          <FieldRow label="Collection" value={`${copies} ${copies === 1 ? "card" : "cards"}`} onPress={() => navigate("/collection")} />
          {last.data && (
            <FieldRow
              label="Last game"
              value={[last.data.winnerIsMe ? "You won" : last.data.winnerName && `${last.data.winnerName} won`, last.data.myCommander && `you played ${last.data.myCommander.split(",")[0]}`].filter(Boolean).join(" · ") || "Saved"}
              onPress={() => navigate(`/join/${last.data!.id}`)}
            />
          )}
        </div>
        {/* shortcut: hidden cards are not on the profile yet. */}
        <ArtistCredits printingIds={[...shown, ...more].map((d) => d.artPrintingId)} />
      </div>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span className={styles.stat}>
      <span className="t-title-m">{value}</span>
      <span className="t-caption">{label}</span>
    </span>
  );
}
