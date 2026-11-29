"use client";

import { useSyncExternalStore } from "react";
import {
  getServerTvPreview,
  getTvPreview,
  subscribeTvPreview,
} from "./tv-preview";
import { usePointerKind } from "./usePointerKind";

/*
 * A landing está no modo TV? Sim quando o aparelho é uma TV (controle remoto)
 * ou quando o endereço termina em #tv (para ver a versão da TV em qualquer
 * tela). Quem usa: a troca de landing (LandingScreen), o painel de Ajustes,
 * que na TV mostra só o essencial, e a gaveta (SidePanel), que na TV também
 * fecha com três setas para a direita.
 */
export function useTvMode(): boolean {
  const kind = usePointerKind();
  const preview = useSyncExternalStore(
    subscribeTvPreview,
    getTvPreview,
    getServerTvPreview,
  );

  return kind === "remote" || preview;
}
