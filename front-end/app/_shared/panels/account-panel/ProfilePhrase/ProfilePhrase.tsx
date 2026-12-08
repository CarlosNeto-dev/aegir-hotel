"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { cleanPhrase, PHRASE_MAX } from "@/app/_shared/auth/guest-profile";
import styles from "./ProfilePhrase.module.scss";

type ProfilePhraseProps = {
  value: string;
  onSave: (phrase: string) => Promise<boolean>;
};

const PLACEHOLDER = "Escreva uma frase sobre você";

const NOT_SAVED = "Não deu para salvar a frase. Tente de novo.";

/* O lápis ao lado da frase, decorativo: o aria-label do botão já diz a ação. */
function IconPen() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16z" />
    </svg>
  );
}

/*
 * A frase do perfil, embaixo do nome. Parada, é um botão com o texto e o
 * lápis; ao clicar vira um campo de até 80 letras, com a contagem. Enter ou
 * sair do campo salva, Esc desiste (sem fechar o painel junto). Se a API
 * recusar, a frase antiga volta e um aviso diz para tentar de novo.
 */
export default function ProfilePhrase({ value, onSave }: ProfilePhraseProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const finished = useRef(false);
  const countId = useId();
  const inputId = useId();

  useEffect(() => {
    if (editing) inputRef.current?.focus();
    else if (returnFocus.current) buttonRef.current?.focus();
    returnFocus.current = false;
  }, [editing]);

  function start() {
    finished.current = false;
    setFailed(false);
    setDraft(value);
    setEditing(true);
  }

  async function save(phrase: string) {
    setFailed(!(await onSave(phrase)));
  }

  /*
   * O campo some ao terminar, e o navegador pode mandar um blur nessa hora:
   * o segundo término (um Esc seguido do blur) é ignorado.
   */
  function finish(shouldSave: boolean) {
    if (finished.current) return;
    finished.current = true;
    if (shouldSave && cleanPhrase(draft) !== value) void save(cleanPhrase(draft));
    returnFocus.current = true;
    setEditing(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    finish(true);
  }

  /* O Esc do campo é só do campo: sem isto, o painel inteiro fecharia. */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    finish(false);
  }

  if (editing) {
    return (
      <form className={styles.root} onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor={inputId}>
          Frase do perfil
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className={styles.input}
          value={draft}
          maxLength={PHRASE_MAX}
          placeholder={PLACEHOLDER}
          aria-describedby={countId}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => finish(true)}
        />
        <span id={countId} className={styles.count}>
          {draft.length}/{PHRASE_MAX} · Enter salva, Esc desiste
        </span>
      </form>
    );
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.root}
        data-empty={value ? undefined : ""}
        aria-label={value ? `Editar a frase do perfil: ${value}` : "Escrever uma frase no perfil"}
        onClick={start}
      >
        <span className={styles.text}>{value || PLACEHOLDER}</span>
        <IconPen />
      </button>
      {failed && (
        <p className={styles.error} role="alert">
          {NOT_SAVED}
        </p>
      )}
    </>
  );
}
