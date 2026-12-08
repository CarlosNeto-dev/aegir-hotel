"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import { confirmEmailChange } from "@/app/_shared/lib/api/endpoints/auth";
import { PAGES } from "@/app/_shared/lib/pages";
import { readRecoveryToken } from "@/app/redefinir-senha/reset-password-layout/reset-password-utils";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import styles from "./ConfirmEmailMain.module.scss";

/*
 * O que o cartão mostra: o pedido de confirmação (com o erro que deixa
 * tentar de novo), o e-mail trocado, ou um erro final. O final não tem
 * botão, porque repetir não adiantaria: ele leva a Dados da conta, onde se
 * pede outro link.
 */
type ViewState =
  | { step: "ask"; error: string | null }
  | { step: "done" }
  | { step: "final"; error: string; hint: string };

const TEXT = {
  eyebrow: "Aegir · Milos",
  title: "Confirmar e-mail",
  intro: "Confirme para o novo endereço passar a ser o acesso à sua conta.",
  confirm: "Confirmar o e-mail",
  confirming: "Confirmando…",
  done: "E-mail alterado.",
  doneHint: "Daqui em diante, entre com o e-mail novo.",
  accountData: "Ver dados da conta",
  goToAccountData: "Ir para Dados da conta",
  invalid: "Este link não vale mais: ele vence em 30 minutos e só funciona uma vez.",
  invalidHint: "Peça outro no cartão E-mail, em Dados da conta.",
  takenHint: "Esse endereço já é de outra conta. Peça a troca para outro e-mail, em Dados da conta.",
  incomplete: "Link incompleto. Abra de novo o link que chegou no e-mail novo.",
  incompleteHint: "Se ele não abrir, peça outro no cartão E-mail, em Dados da conta.",
} as const;

/*
 * A página do link que a API manda ao novo e-mail
 * (/confirmar-email#token=…). Não pede login: o token é a credencial, e o
 * link pode ser aberto em outro aparelho. Nada acontece sem o clique, para
 * uma prévia do link numa conversa não confirmar por engano.
 *
 * O token vem no fragmento (#), que o navegador não manda ao servidor; ele
 * é lido uma vez e sai da barra de endereço (a mesma leitura de
 * /redefinir-senha). Confirmado, o syncSession renova a sessão deste
 * aparelho, se houver uma, para o site mostrar o e-mail novo.
 */
export default function ConfirmEmailMain() {
  const { syncSession } = useAuth();
  const [token, setToken] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>({ step: "ask", error: null });
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const firstView = useRef(view);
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

    const linkToken = linkTokenRef.current;
    setToken(linkToken);
    if (!linkToken) setView({ step: "final", error: TEXT.incomplete, hint: TEXT.incompleteHint });
  }, []);

  useEffect(() => {
    if (view === firstView.current) return;
    feedbackRef.current?.focus();
  }, [view]);

  async function handleConfirm(): Promise<void> {
    if (inFlight.current || !token) return;

    inFlight.current = true;
    setBusy(true);
    try {
      const result = await confirmEmailChange(token);
      if (result.ok) {
        setView({ step: "done" });
        void syncSession();
      } else if (result.reason === "invalid") {
        setView({ step: "final", error: TEXT.invalid, hint: TEXT.invalidHint });
      } else if (result.reason === "taken") {
        setView({ step: "final", error: result.message, hint: TEXT.takenHint });
      } else {
        setView({ step: "ask", error: result.message });
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <main id="conteudo" className={styles.root}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>{TEXT.eyebrow}</p>
        <h1 className={styles.title}>{TEXT.title}</h1>

        {view.step === "done" && (
          <>
            <p ref={feedbackRef} className={styles.done} tabIndex={-1}>
              {TEXT.done}
            </p>
            <p className={styles.message}>{TEXT.doneHint}</p>
            <CurtainLink className={styles.primary} href={PAGES.accountData}>
              {TEXT.accountData}
            </CurtainLink>
          </>
        )}

        {view.step === "final" && (
          <>
            <p ref={feedbackRef} className={styles.error} role="alert" tabIndex={-1}>
              {view.error}
            </p>
            <p className={styles.message}>{view.hint}</p>
            <CurtainLink className={styles.primary} href={PAGES.accountData}>
              {TEXT.goToAccountData}
            </CurtainLink>
          </>
        )}

        {view.step === "ask" && (
          <>
            <p className={styles.message}>{TEXT.intro}</p>

            {view.error && (
              <p ref={feedbackRef} className={styles.error} role="alert" tabIndex={-1}>
                {view.error}
              </p>
            )}

            {token && (
              <button
                type="button"
                className={styles.primary}
                onClick={handleConfirm}
                aria-disabled={busy || undefined}
              >
                {busy ? TEXT.confirming : TEXT.confirm}
              </button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
