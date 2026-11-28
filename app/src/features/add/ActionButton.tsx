import { Icon } from "../../components/icons/Icon";
import styles from "./ActionButton.module.css";

type ActionButtonProps = { open: boolean; onToggle: () => void };

/** Centre nav button. Closed = Omiku pictogram, open = close ×. Opens the action fan. */
export function ActionButton({ open, onToggle }: ActionButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={open ? "Close" : "Add"}
      aria-expanded={open}
      onClick={onToggle}
    >
      {open ? <Icon name="close" className={styles.close} /> : <Pictogram />}
    </button>
  );
}

// Logo/Pictogram drawn solid in the button colour (Figma: Action Button, State=Closed).
function Pictogram() {
  return (
    <svg className={styles.pictogram} viewBox="0 0 22.1375 34" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M0 8.118C0 8.053.053 8 .118 8h6.604c.063 0 .116.051.118.115.061 2.277 1.951 4.116 4.229 4.116 2.274 0 4.162-1.834 4.229-4.107a.118.118 0 0 1 .124-.114c3.744.2 6.716 3.335 6.716 7.084v5.244c0 3.892-3.203 7.094-7.094 7.094H7.094C3.202 27.432 0 24.229 0 20.338V8.118Z" />
      <path d="M5.21 6.035 4.435 2.043a.118.118 0 0 1 .093-.139L14.167.03c.9-.175 1.786.422 1.961 1.323l.94 4.84a.118.118 0 0 1-.141.138 9.6 9.6 0 0 0-1.406-.188h-.106c-1.068 0-1.955.861-1.986 1.929-.038 1.268-1.091 2.291-2.36 2.291-1.271 0-2.326-1.026-2.361-2.297-.029-1.069-.917-1.933-1.987-1.933H5.326a.117.117 0 0 1-.116-.096Z" />
    </svg>
  );
}
