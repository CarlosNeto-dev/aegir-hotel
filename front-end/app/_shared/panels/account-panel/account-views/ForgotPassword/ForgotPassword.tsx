"use client";

import { useState, type FormEvent } from "react";
import { requestPasswordReset } from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "../../AccountField/AccountField";
import AccountShowcase from "../../AccountShowcase/AccountShowcase";
import { FORGOT_PASSWORD_FIELDS } from "../../account-utils/account-fields";
import type { AccountView } from "../../account-utils/account-views";
import styles from "./ForgotPassword.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

export default function ForgotPassword({ onNavigate }: ViewProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    setError(null);
    setIsSubmitting(true);

    let result: Awaited<ReturnType<typeof requestPasswordReset>>;
    try {
      result = await requestPasswordReset(email);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? "Não foi possível conectar à API. Tente novamente."
          : "Não foi possível solicitar o link. Tente novamente.",
      );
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
      <form className={styles.form} onSubmit={handleSubmit}>
        <p className={styles.intro}>
          Digite o e-mail da sua conta. Vamos mandar um link para você criar
          uma senha nova.
        </p>

        {FORGOT_PASSWORD_FIELDS.map((field) => (
          <AccountField key={field.name} {...field} />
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
