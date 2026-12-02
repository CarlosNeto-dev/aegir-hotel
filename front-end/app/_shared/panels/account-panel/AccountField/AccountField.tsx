"use client";

import { useId, useState } from "react";
import type { AccountFieldConfig } from "../account-utils/account-fields";
import styles from "./AccountField.module.scss";

export default function AccountField({
  name,
  label,
  type,
  autoComplete,
  inputMode,
  placeholder,
  help,
  error,
  required,
  minLength,
  maxLength,
}: AccountFieldConfig) {
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);
  const describedBy = [
    help ? helpId : null,
    error ? errorId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={styles.root}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>

      <div className={styles.control}>
        <input
          id={inputId}
          className={styles.input}
          name={name}
          type={isPassword && visible ? "text" : type}
          autoComplete={autoComplete}
          inputMode={inputMode}
          placeholder={placeholder}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />

        {isPassword && (
          <button
            type="button"
            className={styles.reveal}
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? "Ocultar" : "Mostrar"}
          </button>
        )}
      </div>

      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}

      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
