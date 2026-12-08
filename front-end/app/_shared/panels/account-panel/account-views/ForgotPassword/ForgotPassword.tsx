"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { requestPasswordReset } from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "@/app/_shared/forms/AccountField/AccountField";
import AccountPerks from "@/app/_shared/panels/account-panel/AccountPerks/AccountPerks";
import FeedbackButton from "@/app/_shared/forms/FeedbackButton/FeedbackButton";
import { FORGOT_PASSWORD_FIELDS } from "@/app/_shared/panels/account-panel/account-utils/account-fields";
import { checkEmail } from "@/app/_shared/forms/account-rules";
import type { AccountView } from "@/app/_shared/panels/account-panel/account-utils/account-views";
import { FEEDBACK, successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import styles from "./ForgotPassword.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

/*
 * Esqueci a senha: pede o link de troca por e-mail. O formulário usa
 * noValidate: quem explica o erro é o site, em português, e não o balão do
 * navegador (que muda de idioma e some sozinho).
 */
export default function ForgotPassword({ onNavigate }: ViewProps) {
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phase, setPhase] = useState<FeedbackPhase>("idle");
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  const doneTimer = useRef(0);
  const waiting = phase === "busy" || phase === "success";

  useEffect(() => () => window.clearTimeout(doneTimer.current), []);

  /*
   * Esperando: a luz corre na borda do botão e um segundo envio é ignorado.
   * Deu certo: o check se desenha, fica um instante, e a tela muda.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (waiting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const invalidEmail = checkEmail(email);
    setError(null);
    setEmailError(invalidEmail);
    if (invalidEmail) {
      setPhase("error");
      setStatus(FEEDBACK.fix);
      setAttempt((count) => count + 1);
      return;
    }

    setPhase("busy");
    setStatus(FEEDBACK.forgotPassword.busy);
    const result = await requestPasswordReset(email);

    if (result.ok) {
      setPhase("success");
      setStatus(FEEDBACK.forgotPassword.success);
      doneTimer.current = window.setTimeout(() => onNavigate("emailSent"), successDelay());
      return;
    }

    setPhase("error");
    setStatus("");
    setError(result.message);
  }

  return (
    <div className={styles.root}>
      <form
        className={styles.form}
        noValidate
        onChange={() => !waiting && setEmailError(null)}
        onSubmit={handleSubmit}
      >
        <p className={styles.intro}>
          Digite o e-mail da sua conta. Vamos mandar um link para você criar
          uma senha nova.
        </p>

        {FORGOT_PASSWORD_FIELDS.map((field) => (
          <AccountField
            key={field.name}
            {...field}
            error={emailError ?? undefined}
            nudge={emailError ? attempt : 0}
          />
        ))}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <FeedbackButton
          phase={phase}
          label="Enviar link"
          busyLabel={FEEDBACK.forgotPassword.busy}
          status={status}
          showStatus={phase === "success" || (phase === "error" && Boolean(emailError))}
        />
      </form>

      <div className={styles.back}>
        <button
          type="button"
          className={styles.link}
          onClick={() => onNavigate("signIn")}
        >
          Voltar para entrar
        </button>
      </div>

      {/* 30 minutos: a validade do link no back (VALIDADE_TOKEN, identidade/recuperacoes.py). */}
      <AccountPerks
        kicker="Bom saber"
        items={[
          { icon: "clock", text: "O link vale por 30 minutos" },
          { icon: "calendar", text: "Suas reservas continuam guardadas" },
          { icon: "mail", text: "Confira também a caixa de spam" },
        ]}
      />
    </div>
  );
}
