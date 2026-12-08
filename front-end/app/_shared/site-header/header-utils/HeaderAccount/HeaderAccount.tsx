"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/app/_shared/auth/AuthProvider/useAuth";
import { firstName } from "@/app/_shared/auth/auth-utils";
import GuestAvatar from "@/app/_shared/auth/GuestAvatar/GuestAvatar";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import { ACTIONS } from "@/app/_shared/site-header/header-utils/header-items";
import { showsAccount } from "@/app/_shared/site-header/header-utils/header-routes";
import { IconUser } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import styles from "./HeaderAccount.module.scss";

type HeaderAccountProps = {
  /* "header": o círculo de vidro fora da pílula. "tv": o mesmo círculo, sem vidro, no header da TV. */
  variant?: "header" | "tv";
  className?: string;
};

/*
 * O círculo da conta: só o ícone (visitante) ou a inicial (depois do login).
 * Com o mouse ou o foco do teclado, abre para a esquerda e mostra "Entrar"
 * ou "Olá, nome". O aria-label começa pelo mesmo texto (quem fala o que vê,
 * no controle por voz, acha o botão) e traz o nome inteiro.
 */
export default function HeaderAccount({ variant = "header", className = "" }: HeaderAccountProps) {
  const pathname = usePathname();
  const { layer, toggle } = usePanels();
  const { guest, status } = useAuth();

  if (!showsAccount(pathname)) return null;

  return (
    <button
      type="button"
      className={`${styles.root} ${styles[variant]} ${className}`}
      data-theme-piece=""
      data-pending={status === "loading" || undefined}
      aria-haspopup="dialog"
      aria-controls={ACTIONS.account.controls}
      aria-expanded={layer === "account"}
      aria-label={guest ? `Olá, ${firstName(guest.name)}. Sua conta, ${guest.name}` : `${ACTIONS.account.label} na sua conta`}
      onClick={() => toggle("account")}
    >
      <span className={styles.label} aria-hidden="true">
        {guest ? `Olá, ${firstName(guest.name)}` : ACTIONS.account.label}
      </span>
      {guest ? (
        <GuestAvatar guest={guest} className={styles.avatar} />
      ) : (
        <span className={styles.face} aria-hidden="true">
          <IconUser />
        </span>
      )}
    </button>
  );
}
