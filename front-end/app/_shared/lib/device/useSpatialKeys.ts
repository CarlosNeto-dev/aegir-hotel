"use client";

import { useEffect } from "react";
import { nextInDirection, type Direction } from "./spatial-nav";

/* As setas, pelo nome da tecla; qualquer outra tecla não acha nada aqui e passa direto. */
const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/* Os candidatos à seta: o tabindex="-1" fica de fora, porque só recebe foco pelo código. */
const FOCUSABLE = "button, a[href], [tabindex]:not([tabindex='-1'])";

/* Onde as setas já têm dono: o calendário, a lista de suítes e os campos de texto. */
const OWNS_ARROWS = "[role='dialog'], [role='listbox'], input, textarea, select";

/*
 * Um controle que a pessoa vê e pode focar: fora de inert, aria-hidden e
 * popovers, e não escondido (visibility: hidden não recebe foco, e a seta
 * ficaria morta, como a pílula da TV com o calendário aberto).
 */
function reachable(element: HTMLElement): boolean {
  if (element.closest("[inert], [aria-hidden='true']") || element.closest(OWNS_ARROWS)) return false;
  if (getComputedStyle(element).visibility === "hidden") return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
}

/*
 * As setas do controle remoto no modo reserva da TV: cada uma leva ao
 * controle mais perto naquela direção (spatial-nav.ts). Sem foco, a primeira
 * seta acende o ponto de partida ([data-tv-start], a linha da suíte). Quem
 * já usa as setas fica com elas: o calendário e a lista (preventDefault ou o
 * foco lá dentro) e um painel lateral aberto (enabled = false).
 *
 * Escuta na fase de captura: a rolagem pelo teclado (keyboard-scroll.ts) já
 * escutava a window e marcava ▲▼ como usadas antes de este hook ver a tecla.
 * Assim a seta é da navegação primeiro, e a rolagem vê o preventDefault.
 */
export function useSpatialKeys(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    function onKey(event: KeyboardEvent): void {
      const direction = DIRECTIONS[event.key];
      if (!direction || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (active?.closest(OWNS_ARROWS)) return;

      const candidates = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(reachable);
      const from = active && candidates.includes(active) ? active : null;

      if (!from) {
        const start = document.querySelector<HTMLElement>("[data-tv-start]") ?? candidates[0];
        if (!start) return;
        event.preventDefault();
        start.focus();
        return;
      }

      const boxes = candidates.map((element) => element.getBoundingClientRect());
      const next = nextInDirection(from.getBoundingClientRect(), boxes, direction);
      if (next === -1) return;
      event.preventDefault();
      candidates[next].focus();
    }

    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [enabled]);
}
