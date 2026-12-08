"use client";

import { useEffect, type RefObject } from "react";
import { isBackKey } from "@/app/_shared/lib/keyboard";

type CardKeysOptions = {
  enabled: boolean;
  listRef: RefObject<HTMLElement | null>;
  onBack: () => void;
  onExit: () => void;
};

/* ▼ anda para a frente, ▲ para trás; ◀ ▶ ficam com o cursor do campo. */
const STEPS: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

/* Na barra de cima, ◀ ▶ andam entre os controles, como na landing da TV. */
const BAR_STEPS: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowLeft: -1 };

/* A barra: o header (a pílula com as abas e a conta) e a cápsula de Tema/Ajustes. */
const BAR = "[data-site-header], [data-settings-capsule]";

/* Fora de leitura e do foco: escondido, inert ou aria-hidden. */
function outOfReach(element: HTMLElement): boolean {
  return element.closest("[hidden], [inert], [aria-hidden='true']") !== null;
}

/*
 * As paradas das setas: com tudo fechado, o "Alterar" de cada cartão (a
 * linha inteira acende); com um aberto, os campos, os links (o "Ir para
 * Minhas reservas" da recusa do 04) e os botões dele, na ordem da tela.
 * Ficam de fora os escondidos (os outros cartões somem na TV).
 */
function stops(list: HTMLElement): HTMLElement[] {
  const open = list.querySelector<HTMLElement>("[data-open]");
  const found = open
    ? open.querySelectorAll<HTMLElement>("[data-card-body] input, [data-card-body] a[href], [data-card-body] button")
    : list.querySelectorAll<HTMLElement>("[data-card-toggle]");

  return Array.from(found).filter((element) => !outOfReach(element));
}

/*
 * Os controles da barra na ordem do ◀ ▶: o header (marca, abas, conta) e
 * depois a cápsula, como a barra da landing da TV. Só os que têm caixa: o
 * header do celular continua no HTML, escondido pelo CSS.
 */
function barControls(): HTMLElement[] {
  const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
  return [...all("[data-site-header] a, [data-site-header] button"), ...all("[data-settings-capsule] button")].filter(
    (element) => {
      if (outOfReach(element)) return false;
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    },
  );
}

/* O foco está na barra? Pergunta ao próprio foco: com Tab ou um clique, ele chega lá sem o ▲. */
function focusInBar(): boolean {
  const active = document.activeElement;
  return active instanceof Element && active.closest(BAR) !== null;
}

/* A subida para a barra cai na aba da página atual; sem ela, no primeiro controle. */
function barStart(controls: HTMLElement[]): HTMLElement | undefined {
  return controls.find((element) => element.getAttribute("aria-current") === "page") ?? controls[0];
}

/*
 * Para onde vai ▲ ▼ a partir do foco de hoje. Sem foco nos cartões, só o ▼
 * entra (no primeiro). ▲ no primeiro "Alterar", com tudo fechado, sobe para
 * a barra; com um cartão aberto, o ▲ no primeiro campo não sai dele.
 */
function nextStop(list: HTMLElement, step: 1 | -1): HTMLElement | undefined {
  const items = stops(list);
  const index = items.indexOf(document.activeElement as HTMLElement);

  if (index === -1) return step === 1 ? items[0] : undefined;
  if (index === 0 && step === -1 && !list.querySelector("[data-open]")) return barStart(barControls());
  return items[index + step];
}

/*
 * O controle remoto em Dados da conta: ▲ ▼ andam entre os cartões (ou entre
 * os campos do cartão aberto), OK é o clique do próprio botão, e o Voltar
 * fecha o cartão sem salvar; com tudo fechado, volta ao início (onExit).
 * Sem foco nenhum, o primeiro ▼ acende o primeiro cartão. ▲ no primeiro
 * cartão sobe para a barra de cima (as abas da conta, a conta e os Ajustes,
 * que o controle precisa alcançar como nas outras páginas); lá ◀ ▶ andam, OK
 * usa o controle e ▼ ou o Voltar descem de novo ao primeiro cartão.
 *
 * Escuta na fase de captura, como o useSpatialKeys: a rolagem pelo teclado
 * (keyboard-scroll.ts) escuta a window e veria ▲ ▼ antes; com o
 * preventDefault daqui, ela deixa a tecla em paz. Um painel lateral aberto
 * desliga tudo (enabled = false): as teclas são dele.
 */
export function useCardKeys({ enabled, listRef, onBack, onExit }: CardKeysOptions): void {
  useEffect(() => {
    if (!enabled) return;

    /* Na barra: ◀ ▶ trocam o controle, ▼ ou Voltar descem; o resto (OK) é do próprio controle. */
    function onBarKey(event: KeyboardEvent, list: HTMLElement): void {
      const step = BAR_STEPS[event.key];
      if (step) {
        const controls = barControls();
        const next = controls[controls.indexOf(document.activeElement as HTMLElement) + step];
        event.preventDefault();
        next?.focus();
        return;
      }

      if (event.key !== "ArrowDown" && !isBackKey(event)) return;
      event.preventDefault();
      stops(list)[0]?.focus();
    }

    function onKey(event: KeyboardEvent): void {
      const list = listRef.current;
      if (!list || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

      if (focusInBar()) {
        onBarKey(event, list);
        return;
      }

      if (isBackKey(event)) {
        event.preventDefault();
        if (list.querySelector("[data-open]")) onBack();
        else onExit();
        return;
      }

      const step = STEPS[event.key];
      if (!step) return;

      const next = nextStop(list, step);
      if (!next) return;

      event.preventDefault();
      next.focus();
    }

    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [enabled, listRef, onBack, onExit]);
}
