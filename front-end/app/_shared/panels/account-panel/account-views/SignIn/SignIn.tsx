"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import AccountField from "@/app/_shared/forms/AccountField/AccountField";
import AccountPerks from "@/app/_shared/panels/account-panel/AccountPerks/AccountPerks";
import FeedbackButton from "@/app/_shared/forms/FeedbackButton/FeedbackButton";
import { SIGN_IN_FIELDS } from "@/app/_shared/panels/account-panel/account-utils/account-fields";
import { checkEmail } from "@/app/_shared/forms/account-rules";
import type { AccountView } from "@/app/_shared/panels/account-panel/account-utils/account-views";
import { FEEDBACK, successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import styles from "./SignIn.module.scss";

/*
 * initialEmail chega do cadastro: a conta acabou de ser criada com ele.
 * onHold segura esta tela enquanto a API responde e o check se desenha (a
 * sessão chega antes, e sem isso o painel pularia direto para "signedIn").
 */
type ViewProps = {
  onNavigate: (view: AccountView) => void;
  onHold: (hold: boolean) => void;
  initialEmail?: string;
};

type SignInField = "email" | "password";

/*
 * Os erros do Entrar: um por campo antes de enviar, ou uma frase para o
 * formulário. both marca os dois campos quando a API recusa a combinação.
 */
type SignInErrors = Partial<Record<SignInField | "form", string>> & { both?: boolean };

const EMPTY_PASSWORD = "Informe a senha.";

/*
 * Nunca dizer qual dos dois está errado: isso contaria a quem tenta adivinhar
 * se um e-mail tem conta no hotel.
 */
const WRONG_CREDENTIALS = "E-mail ou senha incorretos.";

/*
 * Lê os campos pelo name do formulário (sem estado por campo): o login só
 * precisa dos valores no momento do envio.
 */
function readCredentials(form: HTMLFormElement): { email: string; password: string } {
  const data = new FormData(form);
  return {
    email: String(data.get("email") ?? "").trim(),
    password: String(data.get("password") ?? ""),
  };
}

/* O que está faltando ou errado antes de chamar a API. */
function localErrors(email: string, password: string): SignInErrors {
  const found: SignInErrors = {};
  const emailError = checkEmail(email);
  if (emailError) found.email = emailError;
  if (!password) found.password = EMPTY_PASSWORD;
  return found;
}

/* O primeiro campo marcado: é ele que recebe o foco e desliza. */
function firstMarked(errors: SignInErrors): SignInField | undefined {
  return SIGN_IN_FIELDS.find(({ name }) => errors.both || errors[name])?.name;
}

/* Depois de um envio recusado, o foco vai para o primeiro campo marcado. */
function focusFirstError(form: HTMLFormElement, errors: SignInErrors): void {
  const name = firstMarked(errors);
  const input = name && form.elements.namedItem(name);
  if (input instanceof HTMLInputElement) input.focus();
}

/*
 * O Entrar. A checagem local (e-mail e senha vazia) roda só no envio; o
 * resto quem decide é a API. O formulário usa noValidate, como o cadastro.
 */
export default function SignIn({ onNavigate, onHold, initialEmail }: ViewProps) {
  const { signIn } = useAuth();
  const [phase, setPhase] = useState<FeedbackPhase>("idle");
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<SignInErrors>({});
  const [attempt, setAttempt] = useState(0);
  const doneTimer = useRef(0);
  const waiting = phase === "busy" || phase === "success";
  const hasErrors = Boolean(errors.email || errors.password || errors.form || errors.both);
  const marked = firstMarked(errors);

  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  /* Recusado: mostra os erros e conta uma tentativa (o primeiro campo marcado desliza). */
  function reject(form: HTMLFormElement, found: SignInErrors, note = "") {
    setErrors(found);
    setPhase("error");
    setStatus(note);
    setAttempt((count) => count + 1);
    focusFirstError(form, found);
  }

  /* Corrigir um campo apaga o erro dele e a frase do formulário, já velha. */
  function handleInput(field: SignInField) {
    if (waiting) return;
    setErrors((current) =>
      current[field] || current.both || current.form
        ? { ...current, [field]: undefined, both: false, form: undefined }
        : current,
    );
  }

  /*
   * Esperando: a luz corre na borda do botão e um segundo envio é ignorado.
   * Deu certo: o check se desenha, fica um instante, e só então a tela muda.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (waiting) return;

    const form = event.currentTarget;
    const { email, password } = readCredentials(form);
    const found = localErrors(email, password);
    if (found.email || found.password) {
      reject(form, found, FEEDBACK.fix);
      return;
    }

    setErrors({});
    setPhase("busy");
    setStatus(FEEDBACK.signIn.busy);
    onHold(true);
    const failure = await signIn(email, password);

    if (failure) {
      onHold(false);
      if (failure.credentials) {
        reject(form, { form: WRONG_CREDENTIALS, both: true });
      } else {
        setErrors({ form: failure.message });
        setPhase("error");
        setStatus("");
      }
      return;
    }

    setPhase("success");
    setStatus(FEEDBACK.signIn.success);
    doneTimer.current = window.setTimeout(() => onNavigate("signedIn"), successDelay());
  }

  return (
    <div className={styles.root}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        {SIGN_IN_FIELDS.map((field) => (
          <AccountField
            key={field.name}
            {...field}
            defaultValue={field.name === "email" ? initialEmail : undefined}
            error={errors[field.name]}
            invalid={errors.both}
            nudge={field.name === marked ? attempt : 0}
            onInput={() => handleInput(field.name)}
          />
        ))}

        {errors.form && (
          <p className={styles.error} role="alert">
            {errors.form}
          </p>
        )}

        <div className={styles.forgot}>
          <button
            type="button"
            className={styles.link}
            onClick={() => onNavigate("forgotPassword")}
          >
            Esqueci a senha
          </button>
        </div>

        <FeedbackButton
          phase={phase}
          label="Entrar"
          busyLabel={FEEDBACK.signIn.busy}
          status={status}
          showStatus={phase === "success" || (phase === "error" && hasErrors)}
        />
      </form>

      <div className={styles.switch}>
        <p>Ainda não tem conta?</p>
        <button
          type="button"
          className={styles.secondary}
          onClick={() => onNavigate("signUp")}
        >
          Criar conta
        </button>
      </div>

      <AccountPerks
        kicker="Com a sua conta"
        items={[
          { icon: "calendar", text: "Acompanhe reservas e pagamentos" },
          { icon: "key", text: "Check-in mais rápido na chegada" },
          { icon: "person", text: "Seus dados prontos para a próxima vez" },
        ]}
      />
    </div>
  );
}
