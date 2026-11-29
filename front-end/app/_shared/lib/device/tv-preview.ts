"use client";

import { PREVIEW_HASH, URL_CHANGE_EVENT } from "./tv-detect";

/*
 * A prévia da TV: o endereço termina em #tv? Sem estado guardado aqui, porque
 * a fonte é o próprio endereço. São as três peças que o
 * useSyncExternalStore pede, para o useTvMode ler o #tv sem useState.
 *
 * Os mesmos três avisos que o tv-script.ts escuta, para a marca do CSS e o
 * hook nunca se separarem: hashchange (link ou digitação), popstate
 * (voltar/avançar) e o URL_CHANGE_EVENT, que o tv-script.ts dispara quando
 * alguém chama pushState ou replaceState.
 */
const URL_EVENTS = ["hashchange", "popstate", URL_CHANGE_EVENT];

/* O subscribe: avisa o React quando o endereço muda, por qualquer caminho. */
export function subscribeTvPreview(listener: () => void): () => void {
  URL_EVENTS.forEach((name) => window.addEventListener(name, listener));

  return () => {
    URL_EVENTS.forEach((name) => window.removeEventListener(name, listener));
  };
}

/* O getSnapshot: o endereço de agora termina em #tv? */
export function getTvPreview(): boolean {
  return window.location.hash === PREVIEW_HASH;
}

/* O getServerSnapshot: no servidor não há endereço do navegador. */
export function getServerTvPreview(): boolean {
  return false;
}
