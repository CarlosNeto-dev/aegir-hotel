"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { initials, type Guest } from "@/app/_shared/auth/auth-utils";
import type { GuestProfile, ProfileChange } from "@/app/_shared/auth/guest-profile";
import {
  AUTO_COVER,
  COVER_PHOTOS,
  LINE_ICONS,
  SKY_ICONS,
  type ProfileIconId,
} from "@/app/_shared/auth/profile-catalog";
import ProfileIcon from "@/app/_shared/auth/ProfileIcon/ProfileIcon";
import type { SaveFailure } from "@/app/_shared/auth/profile-store";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { thumbSrc } from "@/app/_shared/lib/data/photo-paths";
import { checkUpload, shrinkPhoto, UPLOAD_HINT, UPLOAD_LIMITS } from "@/app/_shared/panels/account-panel/account-utils/photo-upload";
import styles from "./ProfilePicker.module.scss";

/* Qual imagem a escolha troca: a capa ou a foto de perfil. */
export type PickerMode = "cover" | "avatar";

type ProfilePickerProps = {
  mode: PickerMode;
  guest: Pick<Guest, "name">;
  profile: GuestProfile;
  onChange: (change: ProfileChange, origin?: Element | null) => Promise<SaveFailure | null>;
  onClose: () => void;
};

const TITLES: Record<PickerMode, string> = {
  cover: "Trocar capa",
  avatar: "Trocar foto de perfil",
};

/* Cada recusa diz o que fazer em seguida, sem culpar a pessoa. */
const FAILURES: Record<SaveFailure, string> = {
  "too-large": "A foto ficou pesada demais, mesmo reduzida. Tente outra.",
  unsupported: "Use uma foto em JPG, PNG ou WebP.",
  unreadable: "Não deu para abrir esta foto. Tente outra.",
  failed: "Não deu para salvar agora. Tente de novo.",
};

/* A escolha atual como o valor do rádio marcado ("icon:wave", "photo:main-pool"...). */
function currentValue(mode: PickerMode, profile: GuestProfile): string {
  if (mode === "cover") {
    const { cover } = profile;
    return cover.kind === "photo" ? `photo:${cover.id}` : cover.kind;
  }
  const { avatar } = profile;
  return avatar.kind === "icon" ? `icon:${avatar.id}` : avatar.kind;
}

/* O valor de um rádio de volta para a mudança do perfil. */
function changeFor(mode: PickerMode, value: string): ProfileChange {
  const [kind, id] = value.split(":");
  if (mode === "cover") {
    return kind === "photo"
      ? { cover: { kind: "photo", id: id as (typeof COVER_PHOTOS)[number]["id"] } }
      : { cover: { kind: "auto" } };
  }
  return kind === "icon"
    ? { avatar: { kind: "icon", id: id as ProfileIconId } }
    : { avatar: { kind: "initials" } };
}

/* A seta de envio da opção "Enviar sua foto", decorativa. */
function IconUpload() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M12 16V4M7 9l5-5 5 5M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  );
}

/*
 * A escolha da capa ou da foto de perfil. Ela entra no lugar dos cards (e
 * não por cima), então nada fica escondido atrás dela e o Tab segue a
 * ordem da tela. Cada opção é um rádio de verdade: as setas andam entre
 * elas, e a escolha vale na hora (o "Pronto" só fecha). Esc também fecha,
 * sem fechar o painel.
 */
export default function ProfilePicker({ mode, guest, profile, onChange, onClose }: ProfilePickerProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const statusId = useId();
  const errorId = useId();
  const name = useId();
  const value = currentValue(mode, profile);
  const uploaded = mode === "cover" ? profile.cover : profile.avatar;

  useEffect(() => {
    titleRef.current?.focus();
  }, [mode]);

  /* A escolha aparece na hora; se a API recusar, ela volta e o aviso explica. */
  async function choose(next: string, origin: Element | null) {
    setError(null);
    const failure = await onChange(changeFor(mode, next), origin);
    if (failure) setError(FAILURES[failure]);
  }

  /*
   * Checa, reduz e envia a foto escolhida. O input volta a vazio na hora:
   * sem isso, escolher o mesmo arquivo de novo não dispararia o change.
   */
  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const origin = input.closest("label");
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    const problem = checkUpload(file);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const image = await shrinkPhoto(file, UPLOAD_LIMITS[mode]);
      const upload = { kind: "upload", image } as const;
      const failure = await onChange(mode === "cover" ? { cover: upload } : { avatar: upload }, origin);
      if (failure) setError(FAILURES[failure]);
    } catch {
      setError(FAILURES.unreadable);
    } finally {
      setBusy(false);
    }
  }

  /* O "Voltar" (Esc, ou o do controle da TV) fecha só a escolha, não o painel. */
  function handleKeyDown(event: KeyboardEvent) {
    if (!isBackKey(event.nativeEvent)) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }

  /* Um rádio do grupo, marcado quando é a escolha atual. */
  function radio(optionValue: string, label: string) {
    return (
      <input
        className={styles.radio}
        type="radio"
        name={name}
        value={optionValue}
        checked={value === optionValue}
        aria-label={label}
        onChange={(event) => void choose(optionValue, event.currentTarget.closest("label"))}
      />
    );
  }

  const upload = (
    <label className={styles.upload} data-selected={uploaded.kind === "upload" ? "" : undefined}>
      <input
        className={styles.radio}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-describedby={error ? `${statusId} ${errorId}` : statusId}
        onChange={handleFile}
      />
      {uploaded.kind === "upload" ? (
        // Um endereço blob: deste navegador: o next/image não teria o que otimizar.
        <img className={styles.uploadPreview} data-shape={mode} src={uploaded.src} alt="" />
      ) : (
        <span className={styles.uploadIcon}>
          <IconUpload />
        </span>
      )}
      <span className={styles.uploadText}>
        {uploaded.kind === "upload" ? "Trocar a sua foto" : "Enviar sua foto"}
        <small>{UPLOAD_HINT}</small>
      </span>
    </label>
  );

  return (
    <section className={styles.root} aria-labelledby={titleId} onKeyDown={handleKeyDown}>
      <div className={styles.head}>
        <h3 ref={titleRef} id={titleId} className={styles.title} tabIndex={-1}>
          {TITLES[mode]}
        </h3>
        <button type="button" className={styles.done} onClick={onClose}>
          Pronto
        </button>
      </div>

      {mode === "avatar" ? (
        <>
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Sua foto</legend>
            <div className={styles.pair}>
              <label className={styles.option} data-shape="row">
                {radio("initials", "Iniciais")}
                <span className={styles.initials} aria-hidden="true">
                  {initials(guest.name)}
                </span>
                <span className={styles.optionText}>Iniciais</span>
              </label>
              {upload}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.legend}>Traço único</legend>
            <div className={styles.grid}>
              {LINE_ICONS.map((icon) => (
                <label key={icon.id} className={styles.option} data-shape="circle" data-family="line" title={icon.label}>
                  {radio(`icon:${icon.id}`, icon.label)}
                  <ProfileIcon id={icon.id} className={styles.icon} />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.legend}>Céu de Milos</legend>
            <div className={styles.grid}>
              {SKY_ICONS.map((icon) => (
                <label key={icon.id} className={styles.option} data-shape="circle" data-family="sky" title={icon.label}>
                  {radio(`icon:${icon.id}`, icon.label)}
                  <ProfileIcon id={icon.id} className={styles.icon} />
                </label>
              ))}
            </div>
          </fieldset>
        </>
      ) : (
        <>
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Fotos do Aegir</legend>
            <div className={styles.grid}>
              <label className={styles.option} data-shape="photo" title="Automática: muda com o tema">
                {radio("auto", "Automática, muda com o tema")}
                <span className={styles.auto} aria-hidden="true">
                  <Image src={thumbSrc(AUTO_COVER.light)} alt="" fill sizes="10rem" />
                  <Image src={thumbSrc(AUTO_COVER.dark)} alt="" fill sizes="10rem" />
                </span>
                <span className={styles.badge} aria-hidden="true">
                  Auto
                </span>
              </label>
              {COVER_PHOTOS.map((photo) => (
                <label key={photo.id} className={styles.option} data-shape="photo" title={photo.label}>
                  {radio(`photo:${photo.id}`, photo.label)}
                  <Image className={styles.thumb} src={thumbSrc(photo.id)} alt="" fill sizes="10rem" />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.legend}>Sua foto</legend>
            {upload}
          </fieldset>
        </>
      )}

      <p id={statusId} className={styles.status} role="status">
        {busy ? "Preparando a foto…" : ""}
      </p>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
