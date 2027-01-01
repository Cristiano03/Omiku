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
    <Screen utility>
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
            <FieldRow label="Terms of use" onPress={() => navigate("/settings/terms")} />
            <FieldRow label="Privacy policy" onPress={() => navigate("/settings/privacy")} />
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
export const TermsPage = () => <LegalPage title="Terms of use" updated="19 Nov 2026" sections={TERMS} />;

// TODO before publishing: who runs Omiku and the email to write to (the law asks for both). Keep this page off `main` until then.
const CONTROLLER = "[name and email to be added]";

// Describes what the app really does: when it stores something new or uses a new service, update it here.
const PRIVACY: [string, string][] = [
  ["Who is responsible", `Omiku is run by ${CONTROLLER}. Write there for anything about your data.`],
  ["What we store", "Your email and password (the password is stored scrambled: nobody can read it). What you add: profile, collection, wishlist, decks, notes, friends, posts, likes, comments, trades, gifts, loans and saved games, plus a history of your recent changes. Without an account, none of this reaches our database, unless someone types your name in a game they save."],
  ["Why we use it", "To run the service you ask for when you sign up, and to keep it safe from abuse, which is our legitimate interest. No ads, no profiling, and we never sell your data."],
  ["Who can see it", "You choose in Settings: Public, Friends or Only me. Unless you change it, your friends see your profile, your collection and the decks you don’t hide, and players can find you by username. Decks you publish can be seen by anyone with an account. With Only me, nobody sees them. People you trade or play with see those trades and games. Anyone with the link or QR code of a saved game can see its players and results for 7 days."],
  ["Services we rely on", "Supabase keeps accounts and data, on servers in Germany. Google Firebase delivers the app and Google Fonts its lettering. Scryfall gives card data and images: your card searches go straight to it. jsDelivr delivers the card reader when you open Scan. Like any website, they receive your IP address and browser details. Some may process data outside the EU, under the safeguards the law requires."],
  ["Camera", "Scan reads cards on your device. Camera images are never sent or saved."],
  ["On your device", "No advertising or tracking cookies. We save only what the app needs: your login, preferences, recent searches, the game in progress and a copy of your lists to use offline."],
  ["How long we keep it", "As long as you have an account. Settings › Delete profile removes your account and its data from our database right away. In games saved by other players, the name written at your seat stays, no longer linked to you."],
  ["Your rights", "You can ask to see, correct, export, limit or delete your data, or object to its use: write to the contact above. You can also complain to your data protection authority; in Italy it’s the Garante (garanteprivacy.it)."],
  ["Age and changes", "You must be 14 or older. If this policy changes, we update this page and tell you in the app when the change is important."],
];

/** Settings · Privacy policy (/settings/privacy). Not in Figma: same layout as Terms. */
export const PrivacyPage = () => <LegalPage title="Privacy policy" updated="29 Dec 2026" sections={PRIVACY} />;

function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: [string, string][] }) {
  return (
    <Screen utility>
      <DetailHeader parent="/settings/about" />
      <div className={styles.page}>
        <PageHeader title={title} subtitle={`Updated ${updated}`} />
        {sections.map(([heading, text]) => (
          <section key={heading} className={styles.terms}>
            <h2 className="t-subtitle-m">{heading}</h2>
            <p className={`${styles.muted} t-body-m`}>{text}</p>
          </section>
        ))}
      </div>
    </Screen>
  );
}
