"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_PROFILE,
  readProfile,
  subscribeProfile,
  writeProfile,
  type GuestProfile,
} from "./guest-profile";

/* No servidor não existe armazenamento: o perfil padrão (as iniciais). */
function serverProfile(): GuestProfile {
  return DEFAULT_PROFILE;
}

/*
 * O perfil de quem entrou (frase, capa e foto), o mesmo no header e no
 * painel: os dois leem a mesma loja, e uma mudança num redesenha o outro.
 * update grava só o que mudou e devolve false quando o navegador recusou.
 */
export function useGuestProfile(
  email: string,
): [GuestProfile, (change: Partial<GuestProfile>) => boolean] {
  const read = useCallback(() => readProfile(email), [email]);
  const profile = useSyncExternalStore(subscribeProfile, read, serverProfile);

  const update = useCallback(
    (change: Partial<GuestProfile>) => writeProfile(email, { ...readProfile(email), ...change }),
    [email],
  );

  return [profile, update];
}
