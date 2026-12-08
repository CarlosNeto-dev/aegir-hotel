"use client";

import { PREVIEW_HASH, TV_OFF_ATTRIBUTE, URL_CHANGE_EVENT } from "./tv-detect";

/*
 * A prévia da TV e a chave "Modo TV" dos Ajustes. Sem estado guardado aqui:
 * a fonte é o próprio endereço (o #tv) e a marca TV_OFF_ATTRIBUTE no <html>.
 * São as três peças que o useSyncExternalStore pede, para o useTvMode ler
 * as duas sem useState.
 *
 * Os mesmos três avisos que o tv-script.ts escuta, para a marca do CSS e o
 * hook nunca se separarem: hashchange (link ou digitação), popstate
 * (voltar/avançar) e o URL_CHANGE_EVENT, que o tv-script.ts dispara quando
 * alguém chama pushState ou replaceState.
 */
const URL_EVENTS = ["hashchange", "popstate", URL_CHANGE_EVENT];

/*
 * O que a pessoa pediu para esta tela:
 * - "on": o endereço termina em #tv (liga em qualquer aparelho);
 * - "off": a chave dos Ajustes desligou o modo TV (vale só para a TV de verdade);
 * - "auto": nada pedido, vale o aparelho.
 * Um texto, e não um objeto: o useSyncExternalStore compara com ===.
 */
export type TvRequest = "on" | "off" | "auto";

/* O subscribe: avisa o React quando o endereço ou a chave mudam, por qualquer caminho. */
export function subscribeTvPreview(listener: () => void): () => void {
  URL_EVENTS.forEach((name) => window.addEventListener(name, listener));

  return () => {
    URL_EVENTS.forEach((name) => window.removeEventListener(name, listener));
  };
}

/* O getSnapshot: o que a pessoa pediu agora. */
export function getTvRequest(): TvRequest {
  if (window.location.hash === PREVIEW_HASH) return "on";
  return document.documentElement.hasAttribute(TV_OFF_ATTRIBUTE) ? "off" : "auto";
}

/* O getServerSnapshot: no servidor não há endereço nem chave. */
export function getServerTvRequest(): TvRequest {
  return "auto";
}

/*
 * A chave "Modo TV" dos Ajustes. Ligar põe o #tv no endereço (vale em
 * qualquer aparelho); desligar tira o #tv e, numa TV de verdade, põe a marca
 * que faz o aparelho deixar de contar. Nada fica salvo: recarregar a página
 * volta ao que o aparelho é.
 *
 * O replaceState troca o endereço sem navegar; o aviso vai à mão no fim,
 * porque o embrulho do tv-script pode não existir (num teste, por exemplo).
 * Avisar duas vezes não faz mal: o sync e o hook só releem.
 */
export function setTvMode(on: boolean): void {
  document.documentElement.toggleAttribute(TV_OFF_ATTRIBUTE, !on);

  const url = new URL(window.location.href);
  url.hash = on ? PREVIEW_HASH : "";
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}
