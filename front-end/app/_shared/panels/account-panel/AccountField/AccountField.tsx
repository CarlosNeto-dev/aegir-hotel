"use client";

import { useEffect, useId, useRef, useState } from "react";
import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";
import type { AccountFieldConfig } from "../account-utils/account-fields";
import styles from "./AccountField.module.scss";

/*
 * Além da configuração do campo (que já traz o erro a mostrar), o formulário
 * pode mandar um valor inicial (o e-mail que veio do cadastro) e ouvir a saída
 * do campo e cada tecla, para validar ao sair e limpar o erro assim que é
 * corrigido. invalid marca o campo sem frase própria (no login recusado, a
 * frase é uma só para os dois). nudge é a tentativa: cada número novo faz o
 * campo deslizar uma vez (só o primeiro campo recusado recebe).
 */
type AccountFieldProps = AccountFieldConfig & {
  defaultValue?: string;
  invalid?: boolean;
  nudge?: number;
  onBlur?: (value: string) => void;
  onInput?: (value: string) => void;
};

/* O deslize do campo recusado: 6px para a direita e volta. Não é tremor. */
const NUDGE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(0.6rem)", offset: 0.45 },
  { transform: "translateX(0)" },
];

/*
 * Um campo da conta (painel e /redefinir-senha). O erro fica logo abaixo do
 * campo e é lido junto com ele (aria-describedby, erro antes da ajuda). Com
 * menos movimento, o campo recusado não desliza: fica só a cor e a frase.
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
  invalid,
  nudge = 0,
  onBlur,
  onInput,
}: AccountFieldProps) {
  const inputId = useId();
  const [visible, setVisible] = useState(false);
  const controlRef = useRef<HTMLDivElement>(null);
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;
  const isPassword = type === "password";
  const describedBy = [error && errorId, help && helpId].filter(Boolean).join(" ");

  useEffect(() => {
    const control = controlRef.current;
    if (!nudge || !control || typeof control.animate !== "function" || prefersLessMotion()) return;
    const animation = control.animate(NUDGE, {
      duration: 280 * savedPace(1),
      easing: "cubic-bezier(0.33, 1, 0.68, 1)",
    });
    return () => animation.cancel();
  }, [nudge]);

  return (
    <div className={styles.root}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>

      <div ref={controlRef} className={styles.control}>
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
          aria-invalid={error || invalid ? true : undefined}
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
            {/* O nome fica fixo ("Mostrar senha"): ligado ou não, quem diz é o aria-pressed. */}
            Mostrar <span className={styles.subject}>{label.toLowerCase()}</span>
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
