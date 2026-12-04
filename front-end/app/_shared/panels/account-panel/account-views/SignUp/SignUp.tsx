"use client";

import { useState, type FormEvent } from "react";
import {
  register,
  type FieldErrors,
  type FormField,
} from "@/app/_shared/lib/api/endpoints/auth";
import AccountField from "../../AccountField/AccountField";
import { SIGN_UP_FIELDS } from "../../account-utils/account-fields";
import type { AccountView } from "../../account-utils/account-views";
import {
  signUpErrors,
  signUpFieldError,
  type SignUpValues,
} from "../../account-utils/account-rules";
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
  const [pending, setPending] = useState(false);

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
    if (value.trim() || errors[field]) check(field, value);
  }

  function handleInput(field: FormField, value: string) {
    if (errors[field]) check(field, value);
  }

  /*
   * Enquanto a API responde, o botão fica travado por aria-disabled (e não
   * por disabled, que tiraria o foco do botão). Um segundo envio é ignorado.
   */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const values = readValues(form);
    const found = signUpErrors(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstError(form, found);
      return;
    }

    setPending(true);
    const result = await register(values.name, values.email, values.password);

    if (result.ok) {
      onNavigate("signIn", values.email.trim());
      return;
    }

    setPending(false);
    setErrors(result.errors);
    focusFirstError(form, result.errors);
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
            onBlur={(value) => handleBlur(field.name, value)}
            onInput={(value) => handleInput(field.name, value)}
          />
        ))}

        {errors.form && (
          <p className={styles.error} role="alert">
            {errors.form}
          </p>
        )}

        <button
          type="submit"
          className={styles.submit}
          aria-disabled={pending}
        >
          {pending ? "Criando conta…" : "Criar conta"}
        </button>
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
