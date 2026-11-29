"use client";

import { useEffect, useState } from "react";
import { keysOnly, TV_USER_AGENT_MARKERS, userAgentSaysTv } from "./tv-detect";

/*
 * Que tipo de entrada a pessoa usa: "mouse" (computador), "touch" (celular
 * ou tablet) ou "remote" (TV com controle). Quem lê: useTvMode (troca da
 * landing e Ajustes), ScrollCue e SettingsPanel.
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
 * Devolve o tipo de entrada atual. Começa em "mouse" porque o servidor não
 * tem aparelho para ler; o efeito troca pelo palpite do guessKind logo
 * depois da hidratação. O CSS sozinho erra: o Samsung com S Pen diz
 * "pointer: fine" e passaria por computador. Por isso o primeiro pointerdown
 * ou pointermove de verdade confirma ou corrige o palpite, e os seguintes
 * continuam valendo (mouse e toque alternam). Se o palpite foi "remote",
 * nenhum evento muda ele (lockedRemote).
 */
export function usePointerKind(): PointerKind {
  const [kind, setKind] = useState<PointerKind>("mouse");

  useEffect(() => {
    let current = guessKind();
    setKind(current);

    const lockedRemote = current === "remote";

    const applyKind = (next: PointerKind) => {
      if (lockedRemote) return;
      if (next === current) return;
      current = next;
      setKind(next);
    };

    const onPointer = (event: PointerEvent) => {
      const touchLike =
        event.pointerType === "touch" || event.pointerType === "pen";

      if (event.pointerType === "mouse") applyKind("mouse");
      else if (touchLike) applyKind("touch");
    };

    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return kind;
}
