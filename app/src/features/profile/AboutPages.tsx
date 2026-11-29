import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { FieldRow } from "../../components/ui/FieldRow";
import { VERSION } from "./SettingsPage";
import styles from "./Settings.module.css";

const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

/** Settings · About (/settings/about): data sources, legal pages, the Fan Content notice. */
export function AboutPage() {
  const navigate = useNavigate();
  return (
    <Screen>
      <DetailHeader parent="/settings" />
      <div className={styles.page}>
        <PageHeader title="About Omiku" subtitle={`Version ${VERSION}`} />
        <section className={styles.section}>
          <h2 className={`${styles.muted} t-body-s`}>Card data</h2>
          <div className={styles.group}>
            <FieldRow label="Cards, images and prices" value="Scryfall" onPress={() => open("https://scryfall.com")} />
            <FieldRow label="Combos" value="Commander Spellbook" onPress={() => open("https://commanderspellbook.com")} />
          </div>
          <p className={`${styles.muted} t-caption`}>Prices are indicative and update once a day. Tap a source to open its website.</p>
        </section>
        <section className={styles.section}>
          <h2 className={`${styles.muted} t-body-s`}>Legal</h2>
          <div className={styles.group}>
            {/* shortcut: the Privacy policy page isn't designed or written yet (Notion › problems). */}
            <FieldRow label="Terms of use" onPress={() => navigate("/settings/terms")} />
          </div>
        </section>
        <p className={`${styles.muted} t-caption`}>
          Omiku is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
        </p>
      </div>
    </Screen>
  );
}

// Settings · Terms (Figma copy, 19 Nov 2026). The lawyer-checked version replaces it before launch (legal-terms-draft.md).
const TERMS: [string, string][] = [
  ["Agreement", "By creating an account or using Omiku you accept these terms. If you don’t agree, please don’t use Omiku. You must be 14 or older."],
  ["What Omiku is", "Omiku is unofficial Fan Content, not approved or endorsed by Wizards of the Coast. Card data and images come from Scryfall; prices are indicative."],
  ["Your content", "Your collection, decks, notes and photos stay yours. You let us store them and show them to you and to the friends you choose. Delete your account and they are deleted."],
  ["Our code, design and ideas", "The Omiku app, its code, design, name, logo and features belong to us. You may not copy, reverse-engineer, decompile, scrape or resell them, or use them to build a competing app."],
  ["Confidentiality", "Previews, test builds, the waitlist and anything we show you before release are confidential. Don’t share screenshots, recordings, descriptions or ideas from them until we announce them publicly."],
  ["Feedback", "If you send us ideas or feedback, we may use them freely. You don’t gain rights in what we build from them and we don’t owe you payment or credit."],
  ["Fair play", "No cheating, spam, harassment or automated access. We can suspend accounts that break these terms."],
  ["Changes", "If these terms change, we tell you in the app before the change applies. Questions? Write to us from Settings."],
];

/** Settings · Terms (/settings/terms). */
export function TermsPage() {
  return (
    <Screen>
      <DetailHeader parent="/settings/about" />
      <div className={styles.page}>
        <PageHeader title="Terms of use" subtitle="Updated 19 Nov 2026" />
        {TERMS.map(([title, text]) => (
          <section key={title} className={styles.terms}>
            <h2 className="t-subtitle-m">{title}</h2>
            <p className={`${styles.muted} t-body-m`}>{text}</p>
          </section>
        ))}
      </div>
    </Screen>
  );
}
