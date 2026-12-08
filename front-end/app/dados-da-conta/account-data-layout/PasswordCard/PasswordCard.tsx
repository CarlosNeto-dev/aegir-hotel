"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { changePassword, type PasswordChangeErrors } from "@/app/_shared/lib/api/endpoints/auth";
import { checkPassword } from "@/app/_shared/forms/account-rules";
import { successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import CardActions from "@/app/dados-da-conta/account-data-layout/CardActions/CardActions";
import DataCard from "@/app/dados-da-conta/account-data-layout/DataCard/DataCard";
import DataField from "@/app/dados-da-conta/account-data-layout/DataField/DataField";
import type { CardProps } from "@/app/dados-da-conta/account-data-layout/account-data-utils";
import PasswordRules from "@/app/dados-da-conta/account-data-layout/PasswordRules/PasswordRules";
import styles from "./PasswordCard.module.scss";

type PasswordFormProps = {
  tv: boolean;
  onCancel: () => void;
  onSaved: () => void;
};

const SAVED = "Senha trocada. A sua sessão continua neste aparelho.";

const MISSING_CURRENT = "Informe a senha atual.";

/* Aqui a pessoa troca a senha, não cria: o "Crie uma senha." do checkPassword é do cadastro. */
const MISSING_NEXT = "Informe a nova senha.";

/* A API troca a senha e manda cookies novos; o aviso diz o que muda fora daqui. */
const NOTE = "O link de recuperação que estiver aberto deixa de valer.";

/* A regra da nova senha (a mesma do cadastro), com a frase desta página para o campo vazio. */
function nextPasswordError(value: string): string | undefined {
  if (!value) return MISSING_NEXT;
  return checkPassword(value) ?? undefined;
}

/*
 * O formulário da senha: a atual e a nova, lado a lado no computador. A
 * regra da nova se marca a cada tecla, e o salvar só acende quando ela
 * cumpre tudo (checkPassword). "Senha atual incorreta." (403) aparece no
 * campo da atual, e a pessoa continua logada; só o 401 encerra a sessão.
 */
function PasswordForm({ tv, onCancel, onSaved }: PasswordFormProps) {
  const id = useId();
  const currentRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const timer = useRef(0);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<PasswordChangeErrors>({});
  const [phase, setPhase] = useState<FeedbackPhase>("idle");
  const nextValid = checkPassword(next) === null;
  const ruleId = `${id}-rule`;

  useEffect(() => {
    currentRef.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);

  function changeCurrent(value: string) {
    setCurrent(value);
    if (errors.currentPassword || errors.form) setErrors(({ newPassword }) => ({ newPassword }));
  }

  /* Com um erro na tela, ele acompanha a digitação; a lista já mostra o que falta. */
  function changeNext(value: string) {
    setNext(value);
    if (!errors.newPassword && !errors.form) return;
    setErrors(({ currentPassword }) => ({ currentPassword, newPassword: nextPasswordError(value) }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const found: PasswordChangeErrors = {
      currentPassword: current ? undefined : MISSING_CURRENT,
      newPassword: nextPasswordError(next),
    };
    if (found.currentPassword || found.newPassword) {
      setErrors(found);
      setPhase("error");
      (found.currentPassword ? currentRef : nextRef).current?.focus();
      return;
    }

    sending.current = true;
    setErrors({});
    setPhase("busy");
    const result = await changePassword(current, next);

    if (!result.ok) {
      sending.current = false;
      setErrors(result.errors);
      setPhase("error");
      if (result.errors.currentPassword) {
        currentRef.current?.focus();
        currentRef.current?.select();
      } else if (result.errors.newPassword) {
        nextRef.current?.focus();
      }
      return;
    }

    setPhase("success");
    timer.current = window.setTimeout(onSaved, successDelay());
  }

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <div className={styles.fields}>
        <DataField
          id={`${id}-current`}
          label="Senha atual"
          type="password"
          value={current}
          autoComplete="current-password"
          error={errors.currentPassword}
          revealable={!tv}
          inputRef={currentRef}
          onChange={changeCurrent}
        />
        <DataField
          id={`${id}-next`}
          label="Nova senha"
          type="password"
          value={next}
          autoComplete="new-password"
          error={errors.newPassword}
          describedBy={ruleId}
          revealable={!tv}
          inputRef={nextRef}
          onChange={changeNext}
        />
      </div>

      <PasswordRules id={ruleId} value={next} />

      <CardActions
        phase={phase}
        label="Salvar a nova senha"
        error={errors.form}
        blocked={!nextValid}
        tv={tv}
        onCancel={onCancel}
      />

      <p className={styles.note}>{NOTE}</p>
    </form>
  );
}

/*
 * 03 · Senha. Fechado, só pontos (a senha nunca vem da API); aberto, a
 * senha atual, a nova com a regra ao vivo e o aviso do link. O retorno de
 * "trocada" fica no cartão depois que ele fecha.
 */
export default function PasswordCard({ open, hidden, tv, onOpenChange }: CardProps) {
  const titleId = useId();
  const [status, setStatus] = useState("");

  function toggle() {
    if (!open) setStatus("");
    onOpenChange(!open);
  }

  function saved() {
    setStatus(SAVED);
    onOpenChange(false);
  }

  return (
    <DataCard
      number="03"
      label="Senha"
      titleId={titleId}
      subject="a senha"
      value={
        <>
          <span aria-hidden="true">••••••••••</span>
          <span className={styles.spoken}>Senha guardada</span>
        </>
      }
      valueKind="dots"
      open={open}
      hidden={hidden}
      status={status}
      onToggle={toggle}
    >
      <PasswordForm tv={tv} onCancel={() => onOpenChange(false)} onSaved={saved} />
    </DataCard>
  );
}
