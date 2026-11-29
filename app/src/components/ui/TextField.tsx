import { useId, type ReactNode } from "react";
import styles from "./fields.module.css";

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  /** Small action at the end of the label row ("Forgot password?"). */
  labelAction?: ReactNode;
};

/** Labelled text input, 52 px field. The label is a real label element. */
export function TextField({ label, value, onChange, placeholder, error, type = "text", autoComplete, labelAction }: TextFieldProps) {
  const id = useId();
  return (
    <div className={styles.textField}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={`${styles.label} t-body-s`}>
          {label}
        </label>
        {labelAction}
      </div>
      <input
        id={id}
        className={`${styles.field} t-body-m`}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span id={`${id}-error`} className={`${styles.error} t-body-s`}>
          {error}
        </span>
      )}
    </div>
  );
}
