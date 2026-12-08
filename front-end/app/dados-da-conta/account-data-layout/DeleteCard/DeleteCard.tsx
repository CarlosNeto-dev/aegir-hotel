"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useReducer, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import {
  deleteAccount,
  type DeleteAccountErrors,
  type DeleteAccountResult,
} from "@/app/_shared/lib/api/endpoints/auth";
import { useBookings } from "@/app/_shared/lib/api/hooks/useBookings";
import { tvHomeHref } from "@/app/_shared/lib/device/tv-booking-request";
import { PAGES, pageLabel } from "@/app/_shared/lib/pages";
import { curtainTo } from "@/app/_shared/lib/section-nav";
import { holdReducer } from "@/app/_shared/hold/hold-machine";
import DangerHoldButton from "@/app/_shared/hold/DangerHoldButton/DangerHoldButton";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import DataCard from "@/app/dados-da-conta/account-data-layout/DataCard/DataCard";
import DataField from "@/app/dados-da-conta/account-data-layout/DataField/DataField";
import type { CardProps } from "@/app/dados-da-conta/account-data-layout/account-data-utils";
import { DELETE_LABELS, FAILED_MS, FAREWELL_MS, pendingNotice } from "@/app/dados-da-conta/account-data-layout/delete-hold";
import styles from "./DeleteCard.module.scss";

/*
 * O que a exclusão faz, nesta ordem e com este texto. Nada de
 * "apagamos seus dados": o hotel mantém o nome, o e-mail e o histórico.
 */
const FACTS = [
  "Você perde o acesso e sai de todos os aparelhos.",
  "Apagamos a senha, a foto, a capa, a frase e os Ajustes.",
  "O hotel mantém seu nome, e-mail e o histórico das suas reservas.",
] as const;

const MISSING_PASSWORD = "Informe a senha atual.";

/*
 * Dito antes do gesto, junto da pílula: sem isso, quem segura com a senha
 * vazia só descobre depois que segurar não começou.
 */
const PASSWORD_FIRST = "Informe a senha para continuar.";

/* A mesma frase da recusa sem motivo da API (endpoints/auth.ts). */
const DELETE_FAILED = "Não foi possível excluir a conta agora. Tente de novo.";

type DeleteFormProps = {
  tv: boolean;
  onCancel: () => void;
  /* Enquanto o pedido está fora (e depois do sucesso), o cartão não fecha. */
  onLock: (locked: boolean) => void;
};

/*
 * O formulário do cartão 04: os fatos, o aviso das reservas não pagas (a
 * contagem vem da lista de reservas, sem endpoint novo), a senha atual e a
 * pílula de segurar. Sem a senha, uma linha embaixo do campo já diz que ela
 * falta (e a pílula a lê no aria-describedby); segurar assim não começa, e o
 * aviso vai para o campo. Cheia, a pílula envia; 204 mostra "Conta excluída", e depois o
 * site esquece a sessão (a API já apagou os cookies) e vai para o início
 * com replace, para o Voltar do navegador não trazer a página da conta. 403
 * fica no campo, 409 mostra a frase da API como veio e o caminho para
 * Minhas reservas, e qualquer recusa devolve a pílula ao repouso.
 */
function DeleteForm({ tv, onCancel, onLock }: DeleteFormProps) {
  const id = useId();
  const router = useRouter();
  const { forgetSession } = useAuth();
  const { data } = useBookings();
  const passwordRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const [state, dispatch] = useReducer(holdReducer, "idle");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<DeleteAccountErrors>({});
  const [blocked, setBlocked] = useState(false);
  const pending = pendingNotice(data?.filter((booking) => booking.status === "PENDENTE").length ?? 0);
  const waiting = state === "sending" || state === "done";
  /* Com o erro do campo na tela, o aviso já está dito: não repete. */
  const needsPassword = !password && !errors.currentPassword;
  const firstId = `${id}-first`;

  useEffect(() => {
    passwordRef.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);

  function changePassword(value: string) {
    setPassword(value);
    if (errors.currentPassword) setErrors(({ form }) => ({ form }));
  }

  /* Antes de segurar: sem a senha, o aviso vai para o campo e a pílula não enche. */
  function canStart(): boolean {
    if (!password) {
      setErrors({ currentPassword: MISSING_PASSWORD });
      setBlocked(false);
      passwordRef.current?.focus();
      return false;
    }
    setErrors({});
    setBlocked(false);
    return true;
  }

  async function send(): Promise<void> {
    onLock(true);
    // Um erro que escapasse daqui deixaria a pílula em "Excluindo…" e o cartão travado.
    const result = await deleteAccount(password).catch(
      (): DeleteAccountResult => ({ ok: false, sessionEnded: false, blocked: false, errors: { form: DELETE_FAILED } }),
    );

    if (result.ok) {
      dispatch("accepted");
      timer.current = window.setTimeout(() => {
        const href = tvHomeHref(window.location.hash);
        const leave = (target: string) => {
          router.replace(target);
          forgetSession();
        };
        if (!curtainTo(href, pageLabel(href), leave)) leave(href);
      }, FAREWELL_MS);
      return;
    }

    dispatch("refused");
    onLock(false);
    setErrors(result.errors);
    setBlocked(result.blocked);
    if (result.errors.currentPassword) {
      passwordRef.current?.focus();
      passwordRef.current?.select();
    }
    timer.current = window.setTimeout(() => dispatch("reset"), FAILED_MS);
  }

  return (
    <div className={styles.form}>
      <ul className={styles.facts}>
        {FACTS.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>

      {pending && <p className={styles.pending}>{pending}</p>}

      <div className={styles.field}>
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
        {needsPassword && (
          <p id={firstId} className={styles.first}>
            {PASSWORD_FIRST}
          </p>
        )}
      </div>

      {errors.form && (
        <div className={styles.refusal}>
          <p className={styles.error} role="alert">
            {errors.form}
          </p>
          {blocked && (
            <CurtainLink className={styles.link} href={PAGES.myBookings}>
              Ir para Minhas reservas
            </CurtainLink>
          )}
        </div>
      )}

      <div className={styles.actions}>
        <DangerHoldButton
          state={state}
          dispatch={dispatch}
          tv={tv}
          labels={DELETE_LABELS}
          describedBy={needsPassword ? firstId : undefined}
          canStart={canStart}
          onFilled={send}
        />

        {!tv && (
          <button
            type="button"
            className={styles.cancel}
            aria-disabled={waiting || undefined}
            onClick={() => {
              if (!waiting) onCancel();
            }}
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

/*
 * 04 · Excluir conta: o último cartão, separado dos outros e na cor de
 * erro. Fechado, só diz o que é; aberto, os fatos, a senha e o "segure
 * para excluir". Enquanto o pedido está fora, nem o Fechar nem o Esc (nem
 * o Voltar da TV) fecham o cartão: a resposta não pode sumir no meio.
 */
export default function DeleteCard({ open, hidden, tv, onOpenChange }: CardProps) {
  const titleId = useId();
  const locked = useRef(false);

  function toggle() {
    if (locked.current) return;
    onOpenChange(!open);
  }

  return (
    <DataCard
      number="04"
      label="Excluir conta"
      titleId={titleId}
      subject="a conta"
      action="Excluir"
      tone="danger"
      value="Encerrar a conta e o acesso a ela."
      open={open}
      hidden={hidden}
      status=""
      onToggle={toggle}
    >
      <DeleteForm
        tv={tv}
        onCancel={toggle}
        onLock={(value) => {
          locked.current = value;
        }}
      />
    </DataCard>
  );
}
