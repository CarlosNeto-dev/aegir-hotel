"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import { requestEmailChange, type EmailChangeErrors } from "@/app/_shared/lib/api/endpoints/auth";
import { checkEmail } from "@/app/_shared/forms/account-rules";
import { successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import CardActions from "@/app/dados-da-conta/account-data-layout/CardActions/CardActions";
import DataCard from "@/app/dados-da-conta/account-data-layout/DataCard/DataCard";
import DataField from "@/app/dados-da-conta/account-data-layout/DataField/DataField";
import type { CardProps } from "@/app/dados-da-conta/account-data-layout/account-data-utils";
import styles from "./EmailCard.module.scss";

type EmailFormProps = {
  current: string;
  tv: boolean;
  onCancel: () => void;
  onSent: (email: string) => void;
};

const MISSING_EMAIL = "Informe o novo e-mail.";

const SAME_EMAIL = "Esse já é o seu e-mail.";

const MISSING_CURRENT = "Informe a senha atual.";

/* O e-mail só muda pelo link; o aviso diz isso antes de a pessoa enviar. */
const NOTE =
  "Vamos mandar um link para o novo endereço. Até você abrir esse link, o e-mail atual continua sendo o seu acesso.";

/*
 * Depois do 204. A API responde igual quando o endereço já é de outra
 * conta (e aí não manda link), para não revelar quem tem conta: por isso o
 * "se puder ser usado".
 */
function sentMessage(email: string): string {
  return `Se ${email} puder ser usado, o link chega lá e vale por 30 minutos. Até lá, o e-mail atual continua valendo.`;
}

/*
 * A regra do novo e-mail: o mesmo formato do cadastro, com a frase desta
 * página para o vazio, e diferente do de hoje (a API aceitaria e não
 * mandaria nada, e a pessoa ficaria esperando um link que não vem).
 */
function nextEmailError(value: string, current: string): string | undefined {
  const email = value.trim();
  if (!email) return MISSING_EMAIL;
  const format = checkEmail(email);
  if (format) return format;
  if (email.toLowerCase() === current.toLowerCase()) return SAME_EMAIL;
  return undefined;
}

/*
 * O formulário do e-mail: o novo endereço e a senha atual, lado a lado no
 * computador. Nada muda na conta ao enviar: a API só manda o link ao novo
 * endereço. "Senha atual incorreta." (403) aparece no campo da senha, e a
 * pessoa continua logada; só o 401 encerra a sessão.
 */
function EmailForm({ current, tv, onCancel, onSent }: EmailFormProps) {
  const id = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const timer = useRef(0);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<EmailChangeErrors>({});
  const [phase, setPhase] = useState<FeedbackPhase>("idle");

  useEffect(() => {
    emailRef.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);

  /* Com um erro na tela, ele acompanha a digitação e some quando o e-mail serve. */
  function changeEmail(value: string) {
    setEmail(value);
    if (!errors.email && !errors.form) return;
    setErrors(({ currentPassword }) => ({
      currentPassword,
      email: errors.email ? nextEmailError(value, current) : undefined,
    }));
  }

  function changePassword(value: string) {
    setPassword(value);
    if (errors.currentPassword || errors.form) setErrors(({ email: emailError }) => ({ email: emailError }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const found: EmailChangeErrors = {
      email: nextEmailError(email, current),
      currentPassword: password ? undefined : MISSING_CURRENT,
    };
    if (found.email || found.currentPassword) {
      setErrors(found);
      setPhase("error");
      (found.email ? emailRef : passwordRef).current?.focus();
      return;
    }

    sending.current = true;
    setErrors({});
    setPhase("busy");
    const result = await requestEmailChange(email, password);

    if (!result.ok) {
      sending.current = false;
      setErrors(result.errors);
      setPhase("error");
      if (result.errors.currentPassword) {
        passwordRef.current?.focus();
        passwordRef.current?.select();
      } else if (result.errors.email) {
        emailRef.current?.focus();
      }
      return;
    }

    setPhase("success");
    const sent = email.trim();
    timer.current = window.setTimeout(() => onSent(sent), successDelay());
  }

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <div className={styles.fields}>
        <DataField
          id={`${id}-email`}
          label="Novo e-mail"
          type="email"
          value={email}
          autoComplete="email"
          error={errors.email}
          inputRef={emailRef}
          onChange={changeEmail}
        />
        <DataField
          id={`${id}-password`}
          label="Senha atual"
          type="password"
          value={password}
          autoComplete="current-password"
          error={errors.currentPassword}
          revealable={!tv}
          inputRef={passwordRef}
          onChange={changePassword}
        />
      </div>

      <CardActions
        phase={phase}
        label="Enviar o link"
        busyLabel="Enviando…"
        error={errors.form}
        tv={tv}
        onCancel={onCancel}
      />

      <p className={styles.note}>{NOTE}</p>
    </form>
  );
}

/*
 * 02 · E-mail. Fechado, o e-mail de hoje (o acesso à conta); aberto, o novo
 * endereço e a senha atual. O e-mail não muda aqui: muda quando a pessoa
 * abre o link que chega no novo endereço (/confirmar-email). Por isso o
 * cartão fecha com o e-mail de hoje e um aviso de onde olhar.
 */
export default function EmailCard({ open, hidden, tv, onOpenChange }: CardProps) {
  const { guest } = useAuth();
  const titleId = useId();
  const [status, setStatus] = useState("");

  if (!guest) return null;

  function toggle() {
    if (!open) setStatus("");
    onOpenChange(!open);
  }

  function sent(email: string) {
    setStatus(sentMessage(email));
    onOpenChange(false);
  }

  return (
    <DataCard
      number="02"
      label="E-mail"
      titleId={titleId}
      subject="o e-mail"
      value={guest.email}
      open={open}
      hidden={hidden}
      status={status}
      onToggle={toggle}
    >
      <EmailForm current={guest.email} tv={tv} onCancel={() => onOpenChange(false)} onSent={sent} />
    </DataCard>
  );
}
