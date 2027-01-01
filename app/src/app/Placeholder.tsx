import { Screen } from "./layouts/Screen";

/** Temporary screen: title only. Replaced by the real page when its feature is built. */
export function Placeholder({ title }: { title: string }) {
  return (
    <Screen>
      <h1 className="t-title-l">{title}</h1>
      <p className="t-body-m" style={{ color: "var(--text-secondary)" }}>
        Coming soon.
      </p>
    </Screen>
  );
}
