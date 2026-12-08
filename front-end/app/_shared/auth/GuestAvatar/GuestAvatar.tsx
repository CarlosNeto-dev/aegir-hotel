"use client";

import { initials, type Guest } from "@/app/_shared/auth/auth-utils";
import { iconFamily } from "@/app/_shared/auth/profile-catalog";
import ProfileIcon from "@/app/_shared/auth/ProfileIcon/ProfileIcon";
import { useGuestProfile } from "@/app/_shared/auth/useGuestProfile";
import styles from "./GuestAvatar.module.scss";

type GuestAvatarProps = {
  guest: Pick<Guest, "name" | "email">;
  className?: string;
};

/*
 * O círculo de quem entrou, no header e no painel da conta: a foto enviada,
 * o ícone escolhido ou as iniciais (o padrão). É decorativo: o nome já está
 * escrito ao lado ou no aria-label de quem o usa.
 */
export default function GuestAvatar({ guest, className = "" }: GuestAvatarProps) {
  const [{ avatar }] = useGuestProfile(guest.email);

  if (avatar.kind === "upload") {
    return (
      <span className={`${styles.root} ${className}`} data-kind="photo" aria-hidden="true">
        {/* Um endereço blob: deste navegador: o next/image não teria o que otimizar. */}
        <img className={styles.photo} src={avatar.src} alt="" />
      </span>
    );
  }

  if (avatar.kind === "icon") {
    return (
      <span
        className={`${styles.root} ${className}`}
        data-kind={iconFamily(avatar.id)}
        aria-hidden="true"
      >
        <ProfileIcon id={avatar.id} className={styles.icon} />
      </span>
    );
  }

  return (
    <span className={`${styles.root} ${className}`} data-kind="initials" aria-hidden="true">
      {initials(guest.name)}
    </span>
  );
}
