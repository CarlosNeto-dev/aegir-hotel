"use client";

import { PREVIEW_HASH } from "./tv-detect";

/*
 * A prévia da TV: o endereço termina em #tv? Sem estado guardado aqui, porque
 * a fonte é o próprio endereço. São as três peças que o
 * useSyncExternalStore pede, para o useTvMode ler o #tv sem useState.
 *
 * Só o hashchange avisa da troca. A 08.5 (#68) trata o replaceState, que não
 * dispara hashchange: ela precisa avisar este subscribe e o tv-script.ts
 * juntos, senão a marca do CSS e o hook se separam.
 */

/* O subscribe: avisa o React quando o #tv entra ou sai do endereço. */
export function subscribeTvPreview(listener: () => void): () => void {
  window.addEventListener("hashchange", listener);

  return () => window.removeEventListener("hashchange", listener);
}

/* O getSnapshot: o endereço de agora termina em #tv? */
export function getTvPreview(): boolean {
  return window.location.hash === PREVIEW_HASH;
}

/* O getServerSnapshot: no servidor não há endereço do navegador. */
export function getServerTvPreview(): boolean {
  return false;
}
