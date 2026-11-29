"use client";

import { keysOnly, TV_USER_AGENT_MARKERS, userAgentSaysTv } from "./tv-detect";

/*
 * Que tipo de entrada a pessoa usa: "mouse" (computador), "touch" (celular
 * ou tablet) ou "remote" (TV com controle). Quem lê (pelo usePointerKind):
 * useTvMode (troca da landing e Ajustes), ScrollCue e SettingsPanel.
 *
 * "remote" é decidido uma vez, ao carregar, e vale a visita inteira: assim
 * a landing nunca troca de ou para o coverflow da TV no meio do uso (WCAG
 * 2.2, SC 3.2.5). Já "mouse" e "touch" seguem o aparelho e podem alternar.
 */
export type PointerKind = "mouse" | "touch" | "remote";

/*
 * O aparelho é uma TV? Sim se o user agent traz um marcador de TV ou se só
 * existe o controle de setas (as duas pistas de tv-detect.ts, a mesma regra
 * que o script do <head> usa para o CSS). A largura da tela não entra: a TV
 * costuma ter menos pixels CSS que um monitor grande. Só chame no navegador
 * (useEffect ou evento): no servidor não há aparelho, e a resposta não
 * bateria com a do navegador na hidratação.
 */
export function isTvDevice(): boolean {
  const pointerNone = () => window.matchMedia("(pointer: none)").matches;

  return (
    userAgentSaysTv(navigator.userAgent, TV_USER_AGENT_MARKERS) ||
    keysOnly(navigator.maxTouchPoints, pointerNone)
  );
}

/*
 * O palpite inicial, antes de qualquer toque ou mouse. A ordem importa,
 * porque o primeiro "return" vence: TV (isTvDevice); toque (tela com pontos
 * de toque e algum ponteiro "coarse"); sem hover (também toque); senão,
 * mouse. Pode errar, e o hook corrige no primeiro evento de verdade.
 */
function guessKind(): PointerKind {
  if (isTvDevice()) return "remote";

  const coarse =
    window.matchMedia("(pointer: coarse)").matches ||
    window.matchMedia("(any-pointer: coarse)").matches;

  if (navigator.maxTouchPoints > 0 && coarse) return "touch";

  if (window.matchMedia("(hover: none)").matches) return "touch";

  return "mouse";
}

/*
 * A store: o tipo de entrada mora aqui, uma vez só para a página inteira, e
 * não dentro de cada componente. Assim todos os leitores concordam, o
 * palpite é feito uma vez e existe um par só de ouvintes de ponteiro.
 * - kind: null até a primeira leitura no navegador (no servidor não existe).
 * - locked: true se o palpite foi "remote" (a trava da TV, para a visita).
 * - listeners: quem precisa ser avisado quando o tipo muda (o React).
 */
let kind: PointerKind | null = null;
let locked = false;
const listeners = new Set<() => void>();

/*
 * Lê o tipo atual. Na primeira leitura faz o palpite e decide a trava; as
 * seguintes só devolvem o que já está guardado.
 */
function read(): PointerKind {
  if (kind === null) {
    kind = guessKind();
    locked = kind === "remote";
  }

  return kind;
}

/*
 * O primeiro pointerdown ou pointermove de verdade confirma ou corrige o
 * palpite, e os seguintes continuam valendo (mouse e toque alternam). O CSS
 * sozinho erra: o Samsung com S Pen diz "pointer: fine" e passaria por
 * computador. Com a trava do "remote", nenhum evento muda nada.
 */
function onPointer(event: PointerEvent): void {
  if (locked) return;

  const touchLike = event.pointerType === "touch" || event.pointerType === "pen";
  const next: PointerKind | null =
    event.pointerType === "mouse" ? "mouse" : touchLike ? "touch" : null;

  if (next === null || next === kind) return;

  kind = next;
  listeners.forEach((listener) => listener());
}

/*
 * O subscribe do useSyncExternalStore. Liga os ouvintes de ponteiro quando
 * entra o primeiro leitor e desliga quando sai o último. O kind e a trava
 * não voltam ao início: valem a visita inteira (a navegação do App Router
 * não recarrega o documento). Enquanto nenhum leitor está montado, os
 * ouvintes ficam desligados e uma troca de mouse para toque só é notada no
 * próximo evento depois que alguém voltar a ler.
 */
export function subscribePointerKind(listener: () => void): () => void {
  read();

  if (listeners.size === 0) {
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
  }
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;

    window.removeEventListener("pointerdown", onPointer);
    window.removeEventListener("pointermove", onPointer);
  };
}

/* O getSnapshot: o tipo atual, já guardado depois da primeira leitura. */
export function getPointerKind(): PointerKind {
  return read();
}

/*
 * O getServerSnapshot: "mouse", porque o servidor não tem aparelho. O React
 * usa este valor também na hidratação, e só depois troca pelo do navegador,
 * sem aviso de hidratação.
 */
export function getServerPointerKind(): PointerKind {
  return "mouse";
}
