import type { ReactNode } from "react";
import styles from "./headers.module.css";

/** Header of tab screens: large title, optional subtitle, up to two buttons on the right. */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className={styles.page}>
      <div className={styles.titles}>
        <h1 className="t-title-xl">{title}</h1>
        {subtitle && <p className={`${styles.subtitle} t-body-s`}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
