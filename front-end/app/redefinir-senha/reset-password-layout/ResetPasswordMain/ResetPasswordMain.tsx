"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { resetPassword } from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "@/app/_shared/panels/account-panel/AccountField/AccountField";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import {
  readRecoveryToken,
  validateStrongPassword,
} from "../reset-password-utils";
import styles from "./ResetPasswordMain.module.scss";

type ViewState = "form" | "invalidToken" | "success";

export default function ResetPasswordMain() {
  const { openAccountView } = usePanels();
  const [token, setToken] = useState<string | null>(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [view, setView] = useState<ViewState>("form");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  /* undefined = o link ainda não foi lido; null = foi lido e não tinha token. */
  const linkTokenRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    // No Strict Mode (dev) o React roda este efeito duas vezes, e a primeira
    // apaga o #token da URL: a segunda reaproveita o que já foi lido.
    if (linkTokenRef.current === undefined) {
      linkTokenRef.current = readRecoveryToken(window.location.hash);
      if (window.location.hash) {
        window.history.replaceState(
          window.history.state,
          "",
          `${window.location.pathname}${window.location.search}`,
        );
      }
    }

    const recoveryToken = linkTokenRef.current;
    setToken(recoveryToken);
    if (!recoveryToken) setView("invalidToken");
    setTokenReady(true);
  }, []);

  useEffect(() => {
    if (view !== "form") feedbackRef.current?.focus();
  }, [view]);

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;

    if (event.target.name === "password") setPasswordError(null);
    if (event.target.name === "confirmation") setConfirmationError(null);
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !token) return;

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");
    const validationError = validateStrongPassword(password);

    setPasswordError(validationError);
    setConfirmationError(null);
    setFormError(null);

    if (validationError) return;
    if (password !== confirmation) {
      setConfirmationError("As senhas não coincidem.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await resetPassword(token, password);

      if (result.response.status === 204) {
        setView("success");
        return;
      }

      if (result.response.status === 400) {
        setView("invalidToken");
        return;
      }

      if (result.response.status === 422 && result.error) {
        const detail = result.error.detail;
        const message =
          typeof detail === "string"
            ? detail
            : detail.find((item) => item.loc.includes("senha"))?.msg ??
              detail[0]?.msg;
        setPasswordError(
          message || "Não foi possível validar a senha. Tente novamente.",
        );
        return;
      }

      setFormError("Não foi possível redefinir a senha. Tente novamente.");
    } catch {
      setFormError("Não foi possível conectar à API. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.root}>
      <section className={styles.card} aria-labelledby="reset-password-title">
        <p className={styles.eyebrow}>Sua conta</p>
        <h1 id="reset-password-title" className={styles.title}>
          Redefinir senha
        </h1>

        {!tokenReady && (
          <p className={styles.message}>Validando o link de recuperação...</p>
        )}

        {tokenReady && view === "invalidToken" && (
          <>
            <p
              ref={feedbackRef}
              className={styles.message}
              role="alert"
              tabIndex={-1}
            >
              Token de recuperação inválido ou expirado.
            </p>
            <button
              type="button"
              className={styles.primary}
              onClick={() => openAccountView("forgotPassword")}
            >
              Pedir um novo e-mail
            </button>
          </>
        )}

        {view === "success" && (
          <>
            <p
              ref={feedbackRef}
              className={styles.message}
              role="status"
              tabIndex={-1}
            >
              Sua senha foi trocada. Agora entre com a nova senha.
            </p>
            <button
              type="button"
              className={styles.primary}
              onClick={() => openAccountView("signIn")}
            >
              Ir para Entrar
            </button>
          </>
        )}

        {tokenReady && token && view === "form" && (
          <form
            className={styles.form}
            noValidate
            onChange={handleChange}
            onSubmit={handleSubmit}
          >
            <p className={styles.message}>
              Sua senha precisa ter no mínimo 8 caracteres,{" "}
              <strong>incluindo</strong> uma letra maiúscula, uma minúscula, um
              número e um caractere especial.
            </p>

            <AccountField
              name="password"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              help="A senha precisa atender a todos os requisitos acima."
              required
              error={passwordError ?? undefined}
            />
            <AccountField
              name="confirmation"
              label="Confirme a nova senha"
              type="password"
              autoComplete="new-password"
              required
              error={confirmationError ?? undefined}
            />

            {formError && (
              <p className={styles.error} role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className={styles.primary}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Trocando senha..." : "Redefinir senha"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
