"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_PROFILE, type GuestProfile, type ProfileChange } from "./guest-profile";
import {
  loadProfile,
  readProfile,
  saveProfile,
  subscribeProfile,
  type SaveFailure,
} from "./profile-store";

/* Salva uma mudança; devolve null quando deu certo, ou o motivo da recusa. */
export type UpdateProfile = (
  change: ProfileChange,
  beforeRevert?: () => void,
) => Promise<SaveFailure | null>;

/* No servidor não há conta lida: o perfil padrão (as iniciais). */
function serverProfile(): GuestProfile {
  return DEFAULT_PROFILE;
}

/*
 * O perfil de quem entrou (frase, capa e foto), o mesmo no header e no
 * painel: os dois leem a mesma loja, e uma mudança num redesenha o outro.
 * O perfil vem da conta, na API; até ele chegar, vale o padrão.
 */
export function useGuestProfile(email: string): [GuestProfile, UpdateProfile] {
  const read = useCallback(() => readProfile(email), [email]);
  const profile = useSyncExternalStore(subscribeProfile, read, serverProfile);

  useEffect(() => {
    void loadProfile(email);
  }, [email]);

  const update = useCallback<UpdateProfile>(
    (change, beforeRevert) => saveProfile(email, change, beforeRevert),
    [email],
  );

  return [profile, update];
}
