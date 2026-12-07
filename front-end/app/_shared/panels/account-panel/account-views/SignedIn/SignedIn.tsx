"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import type { AccountView } from "../../account-utils/account-views";
import { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import type { CoverChoice, ProfileChange } from "@/app/_shared/auth/guest-profile";
import GuestAvatar from "@/app/_shared/auth/GuestAvatar/GuestAvatar";
import { AUTO_COVER } from "@/app/_shared/auth/profile-catalog";
import { useGuestProfile } from "@/app/_shared/auth/useGuestProfile";
import { useNextBooking } from "@/app/_shared/lib/api/hooks/useNextBooking";
import { photoSrc } from "@/app/_shared/lib/data/photo-paths";
import { PAGES } from "@/app/_shared/lib/pages";
import { usePanels } from "../../../PanelProvider/PanelProvider";
import { useSwapMotion } from "../../account-hooks/useSwapMotion";
import NextStay from "../../NextStay/NextStay";
import { paymentSummary } from "../../account-utils/account-summary";
import ProfilePhrase from "../../ProfilePhrase/ProfilePhrase";
import ProfilePicker, { type PickerMode } from "../../ProfilePicker/ProfilePicker";
import styles from "./SignedIn.module.scss";

type ViewProps = { onNavigate: (view: AccountView) => void };

type Tile = {
  id: "stays" | "payments" | "account" | "signOut";
  label: string;
  summary: string | null;
  icon: ReactNode;
};

/*
 * Os pagamentos de quem entrou. O back-end ainda não lista os pagamentos de
 * uma conta, então não há número para mostrar: o card fica só com o título,
 * sem inventar nada. Quando a API listar, esta função lê de lá e a linha
 * pequena aparece sozinha.
 */
function paidCount(): number | null {
  return null;
}

const COVER_SIZES = "(min-width: 2560px) 72rem, (min-width: 768px) 40rem, 100vw";

/* Os ícones dos cards e dos botões da capa, no mesmo traço do site. */
function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  stays: "M3 18.5V7M3 13.5h18v5M21 18.5v-3a3 3 0 0 0-3-3h-8v1M6.8 8.9a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z",
  payments: "M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3zM9 8h6M9 11.5h6M9 15h3",
  account: "M12 4.9a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2zM4.5 20c1.4-3.6 4.2-5.2 7.5-5.2s6.1 1.6 7.5 5.2",
  signOut: "M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4M10 8l-4 4 4 4M6 12h9",
  image: "M6 4.5h12A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5zM20.5 16l-5-5-9 8.5M9 8.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  open: "M8 16L16 8M9 8h7v7",
} as const;

/*
 * A capa: a foto enviada, uma foto do Aegir ou a automática, que tem as
 * duas fotos e deixa o CSS mostrar a do tema (dia ou noite) sem esperar o
 * React.
 */
function Cover({ choice }: { choice: CoverChoice }) {
  if (choice.kind === "upload") {
    // Um endereço blob: deste navegador: o next/image não teria o que otimizar.
    return <img className={styles.coverImage} src={choice.src} alt="" />;
  }

  if (choice.kind === "photo") {
    return <Image className={styles.coverImage} src={photoSrc(choice.id)} alt="" fill sizes={COVER_SIZES} />;
  }

  return (
    <>
      <Image className={`${styles.coverImage} ${styles.day}`} src={photoSrc(AUTO_COVER.light)} alt="" fill sizes={COVER_SIZES} />
      <Image className={`${styles.coverImage} ${styles.night}`} src={photoSrc(AUTO_COVER.dark)} alt="" fill sizes={COVER_SIZES} />
    </>
  );
}

/*
 * A conta de quem entrou, como no protótipo escolhido (04, "Tudo no
 * centro"): a capa, a foto de perfil no meio da borda dela, o nome e a
 * frase; embaixo, quatro cards. A capa e a foto abrem a escolha no lugar
 * dos cards. O perfil vem da conta, na API (useGuestProfile).
 */
export default function SignedIn({ onNavigate }: ViewProps) {
  const { guest } = useAuth();
  const { close, layer } = usePanels();
  const router = useRouter();
  const [profile, update] = useGuestProfile(guest?.email ?? "");
  const [picking, setPicking] = useState<PickerMode | null>(null);
  const coverButton = useRef<HTMLButtonElement>(null);
  const avatarButton = useRef<HTMLButtonElement>(null);
  const view = useSwapMotion<HTMLDivElement>(picking, "view");
  const coverSwap = useSwapMotion<HTMLDivElement>(profile.cover, "photo", { waitForImages: true });
  const avatarSwap = useSwapMotion<HTMLSpanElement>(profile.avatar, "face", { waitForImages: true });
  const nextBooking = useNextBooking(layer === "account");

  if (!guest) return null;

  const tiles: Tile[] = [
    { id: "stays", label: "Minhas reservas", summary: "Datas, tipo de acomodação e status de cada reserva.", icon: <Icon d={ICONS.stays} /> },
    { id: "payments", label: "Pagamentos feitos", summary: paymentSummary(paidCount()), icon: <Icon d={ICONS.payments} /> },
    { id: "account", label: "Dados da conta", summary: "Nome, e-mail e senha", icon: <Icon d={ICONS.account} /> },
    { id: "signOut", label: "Sair", summary: "Encerrar sessão", icon: <Icon d={ICONS.signOut} /> },
  ];

  // "Minhas reservas" é uma página, então o painel fecha antes de ir (o card e o lembrete).
  function openBookings() {
    close();
    router.push(PAGES.myBookings);
  }

  // "Sair" volta ao Entrar.
  function openTile(id: Tile["id"]) {
    if (id === "signOut") onNavigate("signIn");
    if (id === "stays") openBookings();
  }

  // A escolha nasce do botão clicado; trocar de uma escolha para a outra também.
  function openPicker(mode: PickerMode, opener: HTMLElement) {
    if (picking === mode) return;
    view.prepare(opener, "enter");
    setPicking(mode);
  }

  function closePicker() {
    const opener = picking === "cover" ? coverButton.current : avatarButton.current;
    view.prepare(opener, "leave");
    setPicking(null);
    requestAnimationFrame(() => opener?.focus());
  }

  // A capa ou a foto nova entra por cima da antiga, que esmaece por baixo.
  // Se a API recusar, a volta para a antiga é suave do mesmo jeito.
  function changeProfile(change: ProfileChange, origin?: Element | null) {
    const prepare = () => {
      if (change.cover) coverSwap.prepare(origin, "enter");
      if (change.avatar) avatarSwap.prepare(origin, "enter");
    };

    prepare();
    return update(change, prepare);
  }

  async function savePhrase(phrase: string): Promise<boolean> {
    return (await update({ phrase })) === null;
  }

  return (
    <div className={styles.root}>
      <div className={styles.cover}>
        <div ref={coverSwap.under} className={styles.layer} aria-hidden="true" />
        <div ref={coverSwap.target} className={styles.coverMedia}>
          <Cover choice={profile.cover} />
        </div>
        <button
          ref={coverButton}
          type="button"
          className={styles.coverButton}
          aria-expanded={picking === "cover"}
          onClick={(event) => openPicker("cover", event.currentTarget)}
        >
          <Icon d={ICONS.image} />
          Trocar capa
        </button>
      </div>

      <div className={styles.identity}>
        <button
          ref={avatarButton}
          type="button"
          className={styles.avatarButton}
          aria-label="Trocar foto de perfil"
          aria-expanded={picking === "avatar"}
          onClick={(event) => openPicker("avatar", event.currentTarget)}
        >
          <span ref={avatarSwap.under} className={styles.layer} aria-hidden="true" />
          <span ref={avatarSwap.target} className={styles.avatarFace}>
            <GuestAvatar guest={guest} className={styles.avatar} />
          </span>
          <span className={styles.camera} aria-hidden="true">
            <Icon d={ICONS.camera} />
          </span>
        </button>
        <p className={styles.name}>{guest.name}</p>
        <ProfilePhrase value={profile.phrase} onSave={savePhrase} />
      </div>

      <div className={styles.stage}>
        <div ref={view.under} className={styles.layer} aria-hidden="true" />
        <div ref={view.target} className={styles.view}>
          {picking ? (
            <ProfilePicker
              mode={picking}
              guest={guest}
              profile={profile}
              onChange={changeProfile}
              onClose={closePicker}
            />
          ) : (
            <>
              <NextStay booking={nextBooking} sizes={COVER_SIZES} onOpen={openBookings} />
              <ul className={styles.tiles}>
                {tiles.map((tile) => (
                  <li key={tile.id}>
                    <button
                      type="button"
                      className={styles.tile}
                      onClick={() => openTile(tile.id)}
                    >
                      <span className={styles.chip}>{tile.icon}</span>
                      {tile.id !== "signOut" && (
                        <span className={styles.open}>
                          <Icon d={ICONS.open} />
                        </span>
                      )}
                      <span className={styles.tileText}>
                        <span className={styles.tileLabel}>{tile.label}</span>
                        {tile.summary && <span className={styles.tileSummary}>{tile.summary}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div ref={view.over} className={styles.layer} data-over="" aria-hidden="true" />
      </div>
    </div>
  );
}
