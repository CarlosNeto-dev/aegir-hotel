"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import type { FieldErrors } from "@/app/_shared/lib/api/endpoints/auth";
import { signUpFieldError } from "@/app/_shared/forms/account-rules";
import { successDelay, type FeedbackPhase } from "@/app/_shared/forms/form-feedback";
import type { CardProps } from "@/app/dados-da-conta/account-data-layout/account-data-utils";
import CardActions from "@/app/dados-da-conta/account-data-layout/CardActions/CardActions";
import DataCard from "@/app/dados-da-conta/account-data-layout/DataCard/DataCard";
import DataField from "@/app/dados-da-conta/account-data-layout/DataField/DataField";
import styles from "./NameCard.module.scss";

type NameFormProps = {
  current: string;
  titleId: string;
  tv: boolean;
  onCancel: () => void;
  onSaved: () => void;
};

const SAVED = "Nome salvo.";

/*
 * O formulário do nome, montado só com o cartão aberto: começa com o nome
 * de hoje e com o foco no campo. Checa as regras da API antes de enviar
 * (3 a 125 caracteres, sem os espaços das pontas: as mesmas do cadastro) e
 * de novo ao sair do campo. O nome novo vale no site inteiro pelo
 * AuthProvider (changeName), sem recarregar.
 */
function NameForm({ current, titleId, tv, onCancel, onSaved }: NameFormProps) {
  const { changeName } = useAuth();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const sending = useRef(false);
  const timer = useRef(0);
  const [value, setValue] = useState(current);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [phase, setPhase] = useState<FeedbackPhase>("idle");

  useEffect(() => {
    inputRef.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);

  /* Com um erro na tela, ele acompanha a digitação e some quando o nome serve. */
  function change(next: string) {
    setValue(next);
    if (!errors.name && !errors.form) return;
    const message = errors.name ? signUpFieldError("name", next) : null;
    setErrors(message ? { name: message } : {});
  }

  /* Ao sair do campo, só avisa se o nome mudou: abrir e sair não é erro. */
  function blur() {
    if (value === current || sending.current) return;
    const message = signUpFieldError("name", value);
    if (message) setErrors({ name: message });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const message = signUpFieldError("name", value);
    if (message) {
      setErrors({ name: message });
      setPhase("error");
      inputRef.current?.focus();
      return;
    }

    if (value.trim() === current) {
      onCancel();
      return;
    }

    sending.current = true;
    setErrors({});
    setPhase("busy");
    const failure = await changeName(value);

    if (failure) {
      sending.current = false;
      setErrors(failure.errors);
      setPhase("error");
      if (failure.errors.name) inputRef.current?.focus();
      return;
    }

    setPhase("success");
    timer.current = window.setTimeout(onSaved, successDelay());
  }

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      <DataField
        id={inputId}
        labelledBy={titleId}
        type="text"
        size="title"
        value={value}
        autoComplete="name"
        error={errors.name}
        inputRef={inputRef}
        onChange={change}
        onBlur={blur}
      />
      <CardActions phase={phase} label="Salvar o nome" error={errors.form} tv={tv} onCancel={onCancel} />
    </form>
  );
}

/*
 * 01 · Nome. Fechado, mostra o nome de hoje na letra dos títulos; aberto,
 * um campo só (o rótulo é o próprio "Nome" do cartão, sempre visível). O
 * "Nome salvo." fica no cartão depois que ele fecha.
 */
export default function NameCard({ open, hidden, tv, onOpenChange }: CardProps) {
  const { guest } = useAuth();
  const titleId = useId();
  const [status, setStatus] = useState("");

  if (!guest) return null;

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
      number="01"
      label="Nome"
      titleId={titleId}
      subject="o nome"
      value={guest.name}
      open={open}
      hidden={hidden}
      status={status}
      onToggle={toggle}
    >
      <NameForm current={guest.name} titleId={titleId} tv={tv} onCancel={() => onOpenChange(false)} onSaved={saved} />
    </DataCard>
  );
}
