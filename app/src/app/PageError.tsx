import { EmptyState } from "../components/ui/EmptyState";

/** A page that can't open: its file didn't arrive (offline, or Omiku was updated meanwhile) or it broke. Reloading gets the current version. */
export function PageError() {
  return (
    <main className="screen">
      <EmptyState icon="alert" title="Can't open this page" text="Check your connection and try again." primary={{ label: "Try again", onPress: () => window.location.reload() }} />
    </main>
  );
}
