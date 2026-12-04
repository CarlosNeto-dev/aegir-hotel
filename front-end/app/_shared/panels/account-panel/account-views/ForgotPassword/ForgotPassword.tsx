"use client";

import { useState, type FormEvent } from "react";
import { requestPasswordReset } from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "../../AccountField/AccountField";
import AccountShowcase from "../../AccountShowcase/AccountShowcase";
import { FORGOT_PASSWORD_FIELDS } from "../../account-utils/account-fields";
import type { AccountView } from "../../account-utils/account-views";
import styles from "./ForgotPassword.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* O formulário usa noValidate: quem explica o erro é o site, em português,
   e não o balão do navegador (que muda de idioma e some sozinho). */
function checkEmail(email: string): string | null {
  if (!email) return "Informe o e-mail.";
  if (!EMAIL_FORMAT.test(email)) {
    return "Digite um e-mail válido, como voce@email.com.";
  }
  return null;
}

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

    let result: Awaited<ReturnType<typeof requestPasswordReset>>;
    try {
      result = await requestPasswordReset(email);
    } catch {
      setError("Não foi possível conectar à API. Tente novamente.");
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);
    if (result.response.status === 204) {
      onNavigate("emailSent");
      return;
    }

    const apiError = result.error;
    if (!apiError) {
      setError("Não foi possível solicitar o link. Tente novamente.");
      return;
    }

    const detail = apiError.detail;
    const message =
      typeof detail === "string"
        ? detail
        : detail.map((item) => item.msg).join(" ");
    setError(message || "Não foi possível solicitar o link. Tente novamente.");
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
        photo="garden-spa"
        eyebrow="Recuperar acesso"
        title="Suas reservas continuam guardadas."
      />
    </div>
  );
}
