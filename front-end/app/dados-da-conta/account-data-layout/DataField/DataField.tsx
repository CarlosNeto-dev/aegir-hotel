"use client";

import { useState, type Ref } from "react";
import styles from "./DataField.module.scss";

/*
 * Um campo controlado: a página precisa do valor a cada tecla (a lista da
 * senha e o salvar que só acende com ela válida). Com label, o rótulo mono
 * fica sempre visível em cima; sem label, labelledBy aponta para um texto
 * que já está na tela (o "Nome" do cartão). describedBy junta a ajuda de
 * fora (a regra da senha) ao erro. revealable põe o "Mostrar", que a TV não
 * tem (a sala inteira vê a tela). size="title" é o nome, na letra dos
 * títulos, como o valor que ele troca.
 */
type DataFieldProps = {
  id: string;
  label?: string;
  labelledBy?: string;
  type: "text" | "email" | "password";
  value: string;
  autoComplete: string;
  error?: string;
  describedBy?: string;
  revealable?: boolean;
  size?: "body" | "title";
  inputRef?: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

/*
 * O campo de Dados da conta: as mesmas peças dos formulários da conta (a
 * caixa input-box, o erro form-error com "!" e role="alert", lido junto com
 * o campo pelo aria-describedby), com o rótulo mono do protótipo.
 */
export default function DataField({
  id,
  label,
  labelledBy,
  type,
  value,
  autoComplete,
  error,
  describedBy,
  revealable = false,
  size = "body",
  inputRef,
  onChange,
  onBlur,
}: DataFieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const described = [error && errorId, describedBy].filter(Boolean).join(" ");
  const password = type === "password";

  return (
    <div className={styles.root}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}

      <div className={styles.control}>
        <input
          ref={inputRef}
          id={id}
          className={styles.input}
          data-size={size}
          type={password && visible ? "text" : type}
          value={value}
          autoComplete={autoComplete}
          spellCheck={false}
          aria-labelledby={label ? undefined : labelledBy}
          aria-invalid={error ? true : undefined}
          aria-describedby={described || undefined}
          onChange={(event) => onChange(event.currentTarget.value)}
          onBlur={onBlur}
        />

        {password && revealable && (
          <button
            type="button"
            className={styles.reveal}
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? "Ocultar" : "Mostrar"}
            {label && (
              <>
                {" "}
                <span className={styles.subject}>{label.toLowerCase()}</span>
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
