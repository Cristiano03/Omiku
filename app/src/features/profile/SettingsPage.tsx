import { useState } from "react";
import { useNavigate } from "react-router";
import { Screen } from "../../app/layouts/Screen";
import { toast } from "../../components/feedback/Toast";
import { DetailHeader } from "../../components/layout/DetailHeader";
import { PageHeader } from "../../components/layout/PageHeader";
import { Sheet } from "../../components/layout/Sheet";
import { Button } from "../../components/ui/Button";
import { FieldRow } from "../../components/ui/FieldRow";
import { MenuItem } from "../../components/ui/Menu";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { TextField } from "../../components/ui/TextField";
import { ToggleRow } from "../../components/ui/ToggleRow";
import { authMessage, supabase } from "../../services/omiku/client";
import type { FriendRequests, Privacy } from "../../services/omiku/profile";
import { userMessage } from "../../services/errors";
import { logOut, useAccount } from "../auth/account";
import { setPrefs, updateProfile, usePrefs, useProfile } from "./data";
import styles from "./Settings.module.css";

export const VERSION = "1.0";
const REQUESTS: Record<FriendRequests, string> = { anyone: "From anyone", friends_of_friends: "Friends of friends", nobody: "Nobody" };
type Open = "email" | "password" | "theme" | "requests" | "delete" | null;

/** Settings (/settings): account, theme, privacy, sound, about, delete profile. */
export function SettingsPage() {
  const navigate = useNavigate();
  const account = useAccount();
  const profile = useProfile();
  const prefs = usePrefs();
  const [open, setOpen] = useState<Open>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const email = account.status === "account" ? (account.session.user.email ?? "") : "";
  const close = () => (setOpen(null), setValue(""));

  const savePrivacy = async (patch: { privacy?: Privacy; friendRequests?: FriendRequests }) => {
    if (!profile.data) return;
    try {
      await updateProfile({ ...profile.data, ...patch });
    } catch (e) {
      toast({ label: userMessage(e), icon: "alert" });
    }
  };
  const changeAuth = async (what: "email" | "password") => {
    setBusy(true);
    const { error } = await supabase.auth.updateUser(what === "email" ? { email: value.trim() } : { password: value });
    setBusy(false);
    if (error) return toast({ label: authMessage(error), icon: "alert" });
    close();
    toast({ label: what === "email" ? "Check your new email to confirm it" : "Password changed" });
  };
  const deleteProfile = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("account_delete");
    setBusy(false);
    if (error) return toast({ label: "Couldn't delete your profile. Try again.", icon: "alert" });
    await logOut();
    navigate("/welcome", { replace: true });
  };

  return (
    <>
      <Screen utility>
        <DetailHeader parent="/me" />
        <div className={styles.page}>
          <PageHeader title="Settings" />

          <Section title="Account">
            <FieldRow label="Email" value={email} onPress={() => setOpen("email")} />
            <FieldRow label="Password" value="Change" onPress={() => setOpen("password")} />
            {/* Not in Figma: a way out of the account is needed on every device. */}
            <FieldRow
              label="Log out"
              onPress={async () => {
                await logOut();
                navigate("/welcome", { replace: true });
              }}
            />
          </Section>

          <Section title="App">
            <FieldRow label="App theme" value={prefs.theme === "profile" ? "Matches your profile" : "Neutral"} onPress={() => setOpen("theme")} />
          </Section>

          <section className={styles.section}>
            <h2 className={`${styles.muted} t-body-s`}>Privacy</h2>
            <SegmentedControl
              label="Who sees your profile"
              options={[
                { label: "Public", value: "public" },
                { label: "Friends", value: "friends" },
                { label: "Only me", value: "only_me" },
              ]}
              value={profile.data?.privacy ?? "friends"}
              onChange={(privacy) => void savePrivacy({ privacy })}
            />
            <div className={styles.group}>
              {/* shortcut: "Cards hidden from others" and "Decks hidden from others" come with Friends, when others can see them. */}
              <FieldRow label="Friend requests" value={REQUESTS[profile.data?.friendRequests ?? "anyone"]} onPress={() => setOpen("requests")} />
            </div>
            <p className={`${styles.muted} t-caption`}>Hidden cards are never suggested to your friends.</p>
          </section>

          <Section title="Sound">
            <ToggleRow label="Sound effects" checked={prefs.sounds} onChange={(sounds) => setPrefs({ sounds })} />
            <ToggleRow label="Ambient music in games" checked={prefs.music} onChange={(music) => setPrefs({ music })} />
            <ToggleRow label="Haptics" checked={prefs.haptics} onChange={(haptics) => setPrefs({ haptics })} />
          </Section>
          {/* shortcut: "Your space" (plan limits) and the waitlist card come when the Free plan limits are decided. */}

          <Section title="About">
            <FieldRow label="About and legal" value={`Version ${VERSION}`} onPress={() => navigate("/settings/about")} />
          </Section>

          <div className={styles.group}>
            <FieldRow label="Delete profile" destructive onPress={() => setOpen("delete")} />
          </div>
          <p className={`${styles.muted} t-caption`}>Deletes your profile, collection and decks for good.</p>
        </div>
      </Screen>

      <Sheet open={open === "email" || open === "password"} onClose={close} closeButton title={open === "email" ? "Change email" : "Change password"}>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void changeAuth(open === "email" ? "email" : "password");
          }}
        >
          <TextField
            label={open === "email" ? "New email" : "New password"}
            type={open === "email" ? "email" : "password"}
            autoComplete={open === "email" ? "email" : "new-password"}
            value={value}
            onChange={setValue}
          />
          <Button type="submit" state={busy ? "loading" : value.length >= (open === "email" ? 3 : 8) ? "default" : "disabled"}>
            {open === "email" ? "Send confirmation" : "Change password"}
          </Button>
        </form>
      </Sheet>

      <Sheet open={open === "theme"} onClose={close} closeButton title="App theme">
        <div className={styles.menu}>
          <MenuItem icon="user" title="Matches your profile" subtitle="Your card color tints the app" selected={prefs.theme === "profile"} onSelect={() => (setPrefs({ theme: "profile" }), close())} />
          <MenuItem icon="settings" title="Neutral" subtitle="No tint" selected={prefs.theme === "neutral"} onSelect={() => (setPrefs({ theme: "neutral" }), close())} />
        </div>
      </Sheet>

      <Sheet open={open === "requests"} onClose={close} closeButton title="Friend requests">
        <div className={styles.menu}>
          {(Object.keys(REQUESTS) as FriendRequests[]).map((r) => (
            <MenuItem key={r} icon="people" title={REQUESTS[r]} selected={profile.data?.friendRequests === r} onSelect={() => (void savePrivacy({ friendRequests: r }), close())} />
          ))}
        </div>
      </Sheet>

      <Sheet open={open === "delete"} onClose={close} title="Delete your profile?" subtitle="Your profile, collection, wishlist and decks are deleted for good. This can't be undone.">
        <div className={styles.confirm}>
          <Button variant="secondary" onPress={close}>
            Keep it
          </Button>
          <Button variant="danger" icon="trash" state={busy ? "loading" : "default"} onPress={deleteProfile}>
            Delete for good
          </Button>
        </div>
      </Sheet>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={`${styles.muted} t-body-s`}>{title}</h2>
      <div className={styles.group}>{children}</div>
    </section>
  );
}
