"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  register,
  type FieldErrors,
  type FormField,
} from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "@/app/_shared/forms/AccountField/AccountField";
import FeedbackButton from "@/app/_shared/forms/FeedbackButton/FeedbackButton";
import { SIGN_UP_FIELDS } from "@/app/_shared/panels/account-panel/account-utils/account-fields";
import type { AccountView } from "@/app/_shared/panels/account-panel/account-utils/account-views";
import { FEEDBACK, successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import {
  signUpErrors,
  signUpFieldError,
  type SignUpValues,
} from "@/app/_shared/forms/account-rules";
import styles from "./SignUp.module.scss";

type ViewProps = { onNavigate: (view: AccountView, email?: string) => void };

/* Lê os campos pelo name do formulário, como o Entrar faz. */
function readValues(form: HTMLFormElement): SignUpValues {
  const data = new FormData(form);
  return {
    name: String(data.get("name") ?? ""),
    email: String(data.get("email") ?? ""),
    password: String(data.get("password") ?? ""),
  };
}

/*
 * Depois de um envio recusado, o foco vai para o primeiro campo com erro: o
 * leitor de tela lê o rótulo e a frase do erro (aria-describedby) juntos.
 */
function focusFirstError(form: HTMLFormElement, errors: FieldErrors): void {
  const field = SIGN_UP_FIELDS.find(({ name }) => errors[name]);
  if (!field) return;
  const input = form.elements.namedItem(field.name);
  if (input instanceof HTMLInputElement) input.focus();
}

/*
 * Criar conta. A checagem acontece ao sair de cada campo (não a cada tecla,
 * para não acusar quem ainda está digitando) e, depois que um erro aparece,
 * a cada tecla, para ele sumir assim que for corrigido. O cadastro não abre
 * sessão: com 201, a tela Entrar abre com o e-mail já preenchido.
 */
export default function SignUp({ onNavigate }: ViewProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<FeedbackPhase>("idle");
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  const doneTimer = useRef(0);
  const waiting = phase === "busy" || phase === "success";
  const firstMarked = SIGN_UP_FIELDS.find(({ name }) => errors[name])?.name;
  const hasErrors = Boolean(firstMarked || errors.form);

  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  /* Mexer em um campo também apaga o aviso geral (rede, servidor), já velho. */
  function check(field: FormField, value: string) {
    setErrors((current) => ({
      ...current,
      [field]: signUpFieldError(field, value) ?? undefined,
      form: undefined,
    }));
  }

  /* Um campo vazio só é cobrado no envio: passar por ele com o Tab não é erro. */
  function handleBlur(field: FormField, value: string) {
    if (waiting) return;
    if (value.trim() || errors[field]) check(field, value);
  }

  function handleInput(field: FormField, value: string) {
    if (!waiting && errors[field]) check(field, value);
  }

  /* Recusado: mostra os erros e conta uma tentativa (o primeiro campo marcado desliza). */
  function reject(form: HTMLFormElement, found: FieldErrors, note = "") {
    setErrors(found);
    setPhase("error");
    setStatus(note);
    setAttempt((count) => count + 1);
    focusFirstError(form, found);
  }

  /*
   * Esperando: a luz corre na borda do botão e um segundo envio é ignorado.
   * Deu certo: o check se desenha, fica um instante, e o Entrar abre.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (waiting) return;

    const form = event.currentTarget;
    const values = readValues(form);
    const found = signUpErrors(values);
    if (Object.keys(found).length > 0) {
      reject(form, found, FEEDBACK.fix);
      return;
    }

    setErrors({});
    setPhase("busy");
    setStatus(FEEDBACK.signUp.busy);
    const result = await register(values.name, values.email, values.password);

    if (result.ok) {
      setPhase("success");
      setStatus(FEEDBACK.signUp.success);
      doneTimer.current = window.setTimeout(
        () => onNavigate("signIn", values.email.trim()),
        successDelay(),
      );
      return;
    }

    reject(form, result.errors);
  }

  return (
    <div className={styles.root}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        <p className={styles.intro}>
          Os dados servem para a sua reserva e para o check-in.
        </p>

        {SIGN_UP_FIELDS.map((field) => (
          <AccountField
            key={field.name}
            {...field}
            error={errors[field.name]}
            nudge={field.name === firstMarked ? attempt : 0}
            onBlur={(value) => handleBlur(field.name, value)}
            onInput={(value) => handleInput(field.name, value)}
          />
        ))}

        {errors.form && (
          <p className={styles.error} role="alert">
            {errors.form}
          </p>
        )}

        <FeedbackButton
          phase={phase}
          label="Criar conta"
          busyLabel={FEEDBACK.signUp.busy}
          status={status}
          showStatus={phase === "success" || (phase === "error" && hasErrors)}
        />
      </form>

      <div className={styles.switch}>
        <p>Já tem conta?</p>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => onNavigate("signIn")}
        >
          Entrar
        </button>
      </div>
    </div>
  );
}
