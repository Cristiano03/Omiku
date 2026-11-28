import styles from "./Spinner.module.css";

/** 20 px spinner in the current text colour. */
export function Spinner() {
  return (
    <svg className={styles.spinner} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M17.5 10A7.5 7.5 0 1 1 10 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
