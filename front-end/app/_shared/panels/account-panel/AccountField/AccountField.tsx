"use client";

import { useId, useState } from "react";
import type { AccountFieldConfig } from "../account-utils/account-fields";
import styles from "./AccountField.module.scss";

/*
 * Além da configuração do campo (que já traz o erro a mostrar), o formulário
 * pode mandar um valor inicial (o e-mail que veio do cadastro) e ouvir a saída
 * do campo e cada tecla, para validar ao sair e limpar o erro assim que é
 * corrigido.
 */
type AccountFieldProps = AccountFieldConfig & {
  defaultValue?: string;
  onBlur?: (value: string) => void;
  onInput?: (value: string) => void;
};

/*
 * Um campo da conta (painel e /redefinir-senha). O erro fica logo abaixo do
 * campo e é lido junto com ele (aria-describedby, erro antes da ajuda).
 */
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
  defaultValue,
  onBlur,
  onInput,
}: AccountFieldProps) {
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);
  const describedBy = [error && errorId, help && helpId].filter(Boolean).join(" ");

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
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          onBlur={onBlur && ((event) => onBlur(event.currentTarget.value))}
          onInput={onInput && ((event) => onInput(event.currentTarget.value))}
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

      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}

      {help && (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      )}
    </div>
  );
}
