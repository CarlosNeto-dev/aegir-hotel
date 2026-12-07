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
import {
  checkPassword,
  PASSWORD_RULE,
} from "@/app/_shared/panels/account-panel/account-utils/account-rules";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { readRecoveryToken } from "../reset-password-utils";
import styles from "./ResetPasswordMain.module.scss";

/* O que o cartão mostra: o formulário, o aviso de link inválido ou a senha trocada. */
type ViewState = "form" | "invalidToken" | "success";

/*
 * A página do link de recuperação de senha: lê o token do #token=… e o tira
 * do endereço, e então pede a senha nova. Sem token, ou com um token que a
 * API recusa, oferece pedir um novo e-mail; depois de trocar, leva ao Entrar.
 * Ao mudar de tela, o foco vai para a mensagem, para o leitor de tela lê-la.
 */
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

  /* Mexer num campo apaga o erro dele e o erro geral do formulário. */
  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    if (!(event.target instanceof HTMLInputElement)) return;

    if (event.target.name === "password") setPasswordError(null);
    if (event.target.name === "confirmation") setConfirmationError(null);
    setFormError(null);
  }

  /*
   * Confere a regra da senha e a confirmação antes de chamar a API. Os erros
   * que a API devolve voltam para os campos; um token recusado leva ao aviso
   * de link inválido.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !token) return;

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");
    const validationError = checkPassword(password);

    setPasswordError(validationError);
    setConfirmationError(null);
    setFormError(null);

    if (validationError) return;
    if (password !== confirmation) {
      setConfirmationError("As senhas não coincidem.");
      return;
    }

    setIsSubmitting(true);
    const result = await resetPassword(token, password);
    setIsSubmitting(false);

    if (result.ok) {
      setView("success");
      return;
    }

    if (result.tokenRejected) {
      setView("invalidToken");
      return;
    }

    setPasswordError(result.errors.password ?? null);
    setFormError(result.errors.form ?? null);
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
            <AccountField
              name="password"
              label="Nova senha"
              type="password"
              autoComplete="new-password"
              help={PASSWORD_RULE}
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
