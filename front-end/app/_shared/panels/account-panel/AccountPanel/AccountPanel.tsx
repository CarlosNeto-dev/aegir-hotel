"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import { firstName } from "@/app/_shared/auth/auth-utils";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import SidePanel from "@/app/_shared/panels/SidePanel/SidePanel";
import { ACTIONS } from "@/app/_shared/site-header/header-utils/header-items";
import {
  ACCOUNT_EYEBROW,
  ACCOUNT_VIEWS,
  type AccountView,
} from "@/app/_shared/panels/account-panel/account-utils/account-views";
import { playTurn, snapshotPanel, turnKind, type PanelSnapshot, type TurnKind } from "@/app/_shared/panels/account-panel/account-utils/page-turn";
import EmailSent from "@/app/_shared/panels/account-panel/account-views/EmailSent/EmailSent";
import ForgotPassword from "@/app/_shared/panels/account-panel/account-views/ForgotPassword/ForgotPassword";
import SignedIn from "@/app/_shared/panels/account-panel/account-views/SignedIn/SignedIn";
import SignIn from "@/app/_shared/panels/account-panel/account-views/SignIn/SignIn";
import SignUp from "@/app/_shared/panels/account-panel/account-views/SignUp/SignUp";
import styles from "./AccountPanel.module.scss";

/* As telas que o painel escolhe: a de quem entrou vem sozinha da sessão. */
type GuestView = Exclude<AccountView, "signedIn">;

const SESSION_ENDED = "Sua sessão terminou. Entre de novo para continuar.";

const ACCOUNT_CREATED = "Conta criada. Agora entre com a sua senha.";

/*
 * Ao trocar de tela, o foco vai para o primeiro campo vazio (depois do
 * cadastro, a senha, porque o e-mail já vem preenchido) ou, sem campos, para
 * o primeiro botão.
 */
function focusTarget(root: HTMLElement): HTMLElement | null {
  const empty = Array.from(root.querySelectorAll("input")).find((input) => !input.value);
  return empty ?? root.querySelector<HTMLElement>("input, button");
}

/* O painel inteiro (o diálogo do SidePanel), que a troca de tela cobre. */
function panelOf(root: HTMLElement | null): HTMLElement | null {
  return root?.closest<HTMLElement>('[role="dialog"]') ?? null;
}

/*
 * O painel da conta: as telas de visitante (Entrar, Criar conta, Esqueci a
 * senha, E-mail enviado) e a de quem entrou.
 *
 * Quando a sessão de quem estava logado termina (o AuthProvider conta), o
 * painel abre o Entrar com o aviso. O AuthProvider fica fora do
 * PanelProvider, por isso a ponte é aqui.
 *
 * A troca de tela roda num useLayoutEffect: a tela nova já está no DOM, antes
 * da pintura, e a cópia do painel velho entra por cima para a troca começar.
 */
export default function AccountPanel() {
  const { layer, requestedAccountView, consumeAccountView, open } = usePanels();
  const { guest, signOut, sessionEndings } = useAuth();
  const isOpen = layer === "account";
  const [guestView, setGuestView] = useState<GuestView>("signIn");
  const [requestedGuestView, setRequestedGuestView] =
    useState<GuestView | null>(null);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const turn = useRef<{ snapshot: PanelSnapshot; kind: TurnKind } | null>(null);
  const turnsInFlight = useRef(new Set<() => void>());
  const navigated = useRef(false);
  const view = requestedGuestView ?? (guest ? "signedIn" : guestView);
  const title =
    view === "signedIn"
      ? `Olá, ${firstName(guest?.name ?? "")}`
      : ACCOUNT_VIEWS[view].title;

  useEffect(() => {
    if (!isOpen) {
      navigated.current = false;
      setGuestView("signIn");
      setRequestedGuestView(null);
      setSessionEnded(false);
      setCreatedEmail(null);
      consumeAccountView();
      return;
    }

    if (requestedAccountView) {
      navigated.current = true;
      setRequestedGuestView(requestedAccountView);
      consumeAccountView();
    }
  }, [isOpen, requestedAccountView, consumeAccountView]);

  useEffect(() => {
    if (sessionEndings === 0) return;
    navigated.current = true;
    setGuestView("signIn");
    setRequestedGuestView(null);
    setSessionEnded(true);
    consumeAccountView();
    open("account");
  }, [sessionEndings, consumeAccountView, open]);

  useLayoutEffect(() => {
    const job = turn.current;
    turn.current = null;
    const panel = panelOf(rootRef.current);
    if (!job || !panel) return;
    const inFlight = turnsInFlight.current;
    const stop = playTurn(panel, job.snapshot, job.kind, () => inFlight.delete(stop));
    inFlight.add(stop);
  }, [view]);

  useEffect(() => {
    const inFlight = turnsInFlight.current;
    return () => inFlight.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    if (!navigated.current) return;
    if (rootRef.current) focusTarget(rootRef.current)?.focus();
  }, [view]);

  /*
   * Antes de trocar de tela, guarda uma cópia do painel inteiro para a luz
   * (ou o esmaecer).
   */
  function prepareTurn(next: AccountView) {
    const panel = panelOf(rootRef.current);
    if (!panel || next === view) return;
    const lessMotion = prefersLessMotion() || document.documentElement.hasAttribute("data-tv");
    turn.current = { snapshot: snapshotPanel(panel), kind: turnKind(view, next, lessMotion) };
  }

  /*
   * A tela "signedIn" não é escolhida aqui: ela aparece sozinha quando o
   * AuthProvider recebe o usuário da API. Sair de lá (Sair) encerra a sessão.
   * O e-mail só vem do cadastro que deu certo, para preencher o Entrar.
   */
  function navigate(next: AccountView, email?: string) {
    prepareTurn(next);
    navigated.current = true;
    setSessionEnded(false);
    setRequestedGuestView(null);
    setCreatedEmail(email ?? null);
    if (next === "signedIn") return;
    if (guest) void signOut();
    setGuestView(next);
  }

  return (
    <SidePanel
      layer="account"
      id={ACTIONS.account.controls}
      eyebrow={ACCOUNT_EYEBROW}
      title={title}
    >
      <div ref={rootRef} className={styles.root}>
        {sessionEnded && view === "signIn" && (
          <p className={styles.notice} role="status">
            {SESSION_ENDED}
          </p>
        )}
        {createdEmail && view === "signIn" && (
          <p className={styles.notice} role="status">
            {ACCOUNT_CREATED}
          </p>
        )}
        {view === "signIn" && (
          <SignIn
            onNavigate={navigate}
            onHold={(hold) => setRequestedGuestView(hold ? "signIn" : null)}
            initialEmail={createdEmail ?? undefined}
          />
        )}
        {view === "signUp" && <SignUp onNavigate={navigate} />}
        {view === "forgotPassword" && <ForgotPassword onNavigate={navigate} />}
        {view === "emailSent" && <EmailSent onNavigate={navigate} />}
        {view === "signedIn" && <SignedIn onNavigate={navigate} />}
      </div>
    </SidePanel>
  );
}
