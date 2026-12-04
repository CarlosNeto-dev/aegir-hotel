"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import AccountField from "../../AccountField/AccountField";
import AccountShowcase from "../../AccountShowcase/AccountShowcase";
import { SIGN_IN_FIELDS } from "../../account-utils/account-fields";
import type { AccountView } from "../../account-utils/account-views";
import styles from "./SignIn.module.scss";

/* initialEmail chega do cadastro: a conta acabou de ser criada com ele. */
type ViewProps = { onNavigate: (view: AccountView) => void; initialEmail?: string };

const EMPTY_FIELDS = "Preencha o e-mail e a senha.";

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

export default function SignIn({ onNavigate, initialEmail }: ViewProps) {
  const { signIn } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /*
   * Enquanto a API responde, o botão fica travado por aria-disabled (e não
   * por disabled, que tiraria o foco do botão). Um segundo envio é ignorado.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const { email, password } = readCredentials(event.currentTarget);
    if (!email || !password) {
      setError(EMPTY_FIELDS);
      return;
    }

    setError(null);
    setPending(true);
    const message = await signIn(email, password);

    if (message) {
      setPending(false);
      setError(message);
      return;
    }

    onNavigate("signedIn");
  }

  return (
    <div className={styles.root}>
      <form className={styles.form} noValidate onSubmit={handleSubmit}>
        {SIGN_IN_FIELDS.map((field) => (
          <AccountField
            key={field.name}
            {...field}
            defaultValue={field.name === "email" ? initialEmail : undefined}
          />
        ))}

        {error && (
          <p className={styles.error} role="alert">
            {error}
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

        <button
          type="submit"
          className={styles.submit}
          aria-disabled={pending}
        >
          {pending ? "Entrando…" : "Entrar"}
        </button>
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

      <AccountShowcase
        photo="pergola-lookout"
        eyebrow="Costa sudoeste de Milos"
        title="Sua estadia começa aqui."
      >
        <ul className={styles.details}>
          <li>Acompanhe reservas e pagamentos</li>
          <li>Check-in mais rápido na chegada</li>
          <li>Seus dados prontos para a próxima vez</li>
        </ul>
      </AccountShowcase>
    </div>
  );
}
