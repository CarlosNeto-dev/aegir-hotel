"use client";

import { useState, type FormEvent } from "react";
import { requestPasswordReset } from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "../../AccountField/AccountField";
import AccountShowcase from "../../AccountShowcase/AccountShowcase";
import { FORGOT_PASSWORD_FIELDS } from "../../account-utils/account-fields";
import { checkEmail } from "../../account-utils/account-rules";
import type { AccountView } from "../../account-utils/account-views";
import styles from "./ForgotPassword.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

/* O formulário usa noValidate: quem explica o erro é o site, em português,
   e não o balão do navegador (que muda de idioma e some sozinho). */
export default function ForgotPassword({ onNavigate }: ViewProps) {
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const invalidEmail = checkEmail(email);
    setError(null);
    setEmailError(invalidEmail);
    if (invalidEmail) return;

    setIsSubmitting(true);
    const result = await requestPasswordReset(email);
    setIsSubmitting(false);

    if (result.ok) {
      onNavigate("emailSent");
      return;
    }

    setError(result.message);
  }

  return (
    <div className={styles.root}>
      <form
        className={styles.form}
        noValidate
        onChange={() => setEmailError(null)}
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
          />
        ))}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className={styles.submit}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Enviando..." : "Enviar link"}
        </button>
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

      <AccountShowcase
        photo="thermal-spa"
        eyebrow="Recuperar acesso"
        title="Suas reservas continuam guardadas."
      />
    </div>
  );
}
