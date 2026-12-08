"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import GuestAvatar from "@/app/_shared/auth/GuestAvatar/GuestAvatar";
import { tvHomeHref } from "@/app/_shared/lib/device/tv-booking-request";
import { useIdleHint } from "@/app/_shared/lib/device/useIdleHint";
import { useTvMode } from "@/app/_shared/lib/device/useTvMode";
import { pageLabel } from "@/app/_shared/lib/pages";
import { curtainTo } from "@/app/_shared/lib/section-nav";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { TV_HINTS, guestSince, type CardId, type CardProps } from "@/app/dados-da-conta/account-data-layout/account-data-utils";
import DeleteCard from "@/app/dados-da-conta/account-data-layout/DeleteCard/DeleteCard";
import EmailCard from "@/app/dados-da-conta/account-data-layout/EmailCard/EmailCard";
import NameCard from "@/app/dados-da-conta/account-data-layout/NameCard/NameCard";
import PasswordCard from "@/app/dados-da-conta/account-data-layout/PasswordCard/PasswordCard";
import { useCardKeys } from "@/app/dados-da-conta/account-data-hooks/useCardKeys";
import styles from "./AccountDataMain.module.scss";

const TEXT = {
  title: "Dados da conta",
  intro: "O nome aparece nas suas reservas e nos recibos. O e-mail é o seu acesso à conta.",
  loading: "Carregando os seus dados…",
  signedOut: "Entre para ver e alterar os seus dados.",
  signIn: "Entrar",
} as const;

/*
 * A dica de teclas no pé da TV: some na primeira tecla e volta depois de
 * 6 s parado (useIdleHint, como no modo reserva). É só desenho: o leitor de
 * tela já tem os botões e os rótulos.
 */
function TvHint({ open }: { open: boolean }) {
  const shown = useIdleHint();

  return (
    <p className={styles.hint} aria-hidden="true" data-hidden={!shown || undefined}>
      {TV_HINTS[open ? "open" : "closed"].map((hint) => (
        <span key={hint.action}>
          <b>{hint.keys}</b> {hint.action}
        </span>
      ))}
    </p>
  );
}

/*
 * Dados da conta. À esquerda, fixa no computador, a
 * apresentação: o título, o que cada dado faz, o avatar e "Hóspede desde".
 * À direita, os cartões numerados que abrem no lugar, um por vez: 01 Nome,
 * 02 E-mail, 03 Senha e, separado e na cor de erro, 04 Excluir conta. Sem ninguém
 * logado, a página convida a entrar pelo painel da conta, como Minhas
 * reservas; ao entrar, os cartões aparecem sem recarregar.
 *
 * Na TV (ou com #tv): ▲ ▼ andam entre os cartões, e ▲ no primeiro sobe
 * para o header (as abas, a conta e os Ajustes); OK abre, os outros somem
 * enquanto um está aberto, e o Voltar fecha sem salvar (useCardKeys). Sem
 * "Mostrar" nem "Cancelar", e a dica de teclas no rodapé.
 */
export default function AccountDataMain() {
  const { guest, status } = useAuth();
  const { layer, openAccountView } = usePanels();
  const tv = useTvMode();
  const router = useRouter();
  const listRef = useRef<HTMLUListElement>(null);
  const [openCard, setOpenCard] = useState<CardId | null>(null);
  const signedOut = status === "ready" && !guest;
  const since = guest ? guestSince(guest.createdAt) : null;

  const closeCard = useCallback(() => setOpenCard(null), []);
  const goHome = useCallback(() => {
    const href = tvHomeHref(window.location.hash);
    if (!curtainTo(href, pageLabel(href), router.push)) router.push(href);
  }, [router]);

  useCardKeys({ enabled: tv && !layer && Boolean(guest), listRef, onBack: closeCard, onExit: goHome });

  /* Abrir um cartão fecha o outro; na TV, os outros também somem. */
  function cardProps(id: CardId): CardProps {
    return {
      open: openCard === id,
      hidden: tv && openCard !== null && openCard !== id,
      tv,
      onOpenChange: (open) => setOpenCard(open ? id : null),
    };
  }

  return (
    <main id="conteudo" className={styles.root}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{TEXT.title}</h1>
        <p className={styles.copy}>{TEXT.intro}</p>
        {guest && (
          <div className={styles.who}>
            <GuestAvatar guest={guest} />
            {since && <p className={styles.since}>{since}</p>}
          </div>
        )}
      </div>

      <div className={styles.content}>
        {/* A região de status fica sempre no HTML: o leitor de tela só anuncia mudanças numa região que já existia. */}
        <p className={styles.statusLine} role="status">
          {status === "loading" ? TEXT.loading : ""}
        </p>

        {signedOut && (
          <div className={styles.notice}>
            <p>{TEXT.signedOut}</p>
            <button type="button" className={styles.action} onClick={() => openAccountView("signIn")}>
              {TEXT.signIn}
            </button>
          </div>
        )}

        {guest && (
          <ul ref={listRef} className={styles.list} aria-label="Seus dados">
            <NameCard {...cardProps("name")} />
            <EmailCard {...cardProps("email")} />
            <PasswordCard {...cardProps("password")} />
            <DeleteCard {...cardProps("delete")} />
          </ul>
        )}
      </div>

      {tv && guest && <TvHint open={openCard !== null} />}
    </main>
  );
}
