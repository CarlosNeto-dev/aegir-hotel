"use client";

import { useSyncExternalStore } from "react";
import {
  getServerTvRequest,
  getTvRequest,
  subscribeTvPreview,
} from "./tv-preview";
import { usePointerKind } from "./usePointerKind";

/*
 * A landing está no modo TV? Sim quando o endereço termina em #tv (para ver
 * a versão da TV em qualquer tela), ou quando o aparelho é uma TV (controle
 * remoto) e a chave "Modo TV" dos Ajustes não o desligou. Quem usa: a troca
 * de landing (LandingScreen), o painel de Ajustes, que na TV mostra só o
 * essencial, e a gaveta (SidePanel), que na TV também fecha com três setas
 * para a direita.
 */
export function useTvMode(): boolean {
  const kind = usePointerKind();
  const request = useSyncExternalStore(
    subscribeTvPreview,
    getTvRequest,
    getServerTvRequest,
  );

  return request === "on" || (request === "auto" && kind === "remote");
}
