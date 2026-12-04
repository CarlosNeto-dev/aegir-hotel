"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import { firstName } from "@/app/_shared/auth/auth-utils";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import SidePanel from "@/app/_shared/panels/SidePanel/SidePanel";
import { ACTIONS } from "@/app/_shared/site-header/header-utils/header-items";
import {
  ACCOUNT_EYEBROW,
  ACCOUNT_VIEWS,
  type AccountView,
} from "../account-utils/account-views";
import EmailSent from "../account-views/EmailSent/EmailSent";
import ForgotPassword from "../account-views/ForgotPassword/ForgotPassword";
import SignedIn from "../account-views/SignedIn/SignedIn";
import SignIn from "../account-views/SignIn/SignIn";
import SignUp from "../account-views/SignUp/SignUp";
import styles from "./AccountPanel.module.scss";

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
  const navigated = useRef(false);
  const view: AccountView =
    requestedGuestView ?? (guest ? "signedIn" : guestView);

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

  // A sessão de quem estava logado terminou (o AuthProvider conta): abre o
  // Entrar com o aviso. O AuthProvider fica fora do PanelProvider, por isso a
  // ponte é aqui.
  useEffect(() => {
    if (sessionEndings === 0) return;
    navigated.current = true;
    setGuestView("signIn");
    setRequestedGuestView(null);
    setSessionEnded(true);
    consumeAccountView();
    open("account");
  }, [sessionEndings, consumeAccountView, open]);

  useEffect(() => {
    if (!navigated.current) return;
    if (rootRef.current) focusTarget(rootRef.current)?.focus();
  }, [view]);

  /*
   * A tela "signedIn" não é escolhida aqui: ela aparece sozinha quando o
   * AuthProvider recebe o usuário da API. Sair de lá (Sair) encerra a sessão.
   * O e-mail só vem do cadastro que deu certo, para preencher o Entrar.
   */
  function navigate(next: AccountView, email?: string) {
    navigated.current = true;
    setSessionEnded(false);
    setRequestedGuestView(null);
    setCreatedEmail(email ?? null);
    if (next === "signedIn") return;
    if (guest) void signOut();
    setGuestView(next);
  }

  const title =
    view === "signedIn"
      ? `Olá, ${firstName(guest?.name ?? "")}`
      : ACCOUNT_VIEWS[view].title;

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
          <SignIn onNavigate={navigate} initialEmail={createdEmail ?? undefined} />
        )}
        {view === "signUp" && <SignUp onNavigate={navigate} />}
        {view === "forgotPassword" && <ForgotPassword onNavigate={navigate} />}
        {view === "emailSent" && <EmailSent onNavigate={navigate} />}
        {view === "signedIn" && <SignedIn onNavigate={navigate} />}
      </div>
    </SidePanel>
  );
}
