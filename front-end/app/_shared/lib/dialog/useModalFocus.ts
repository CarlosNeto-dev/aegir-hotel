"use client";

import { useEffect, useRef, type RefObject } from "react";
import { isBackKey } from "@/app/_shared/lib/keyboard";

/* O que o diálogo entrega ao hook: se está aberto, as suas partes e como fechar. */
type ModalFocus = {
  open: boolean;
  /* O invólucro do diálogo: tudo o que está fora dele fica inerte. */
  root: RefObject<HTMLElement | null>;
  /* Onde o Tab fica preso. */
  panel: RefObject<HTMLElement | null>;
  /* Quem recebe o foco ao abrir (o "Fechar", em geral). */
  initial: RefObject<HTMLElement | null>;
  onClose: () => void;
  /*
   * Para onde o foco volta ao fechar, lido na hora de fechar. Sem ele (ou se
   * ele não achar ninguém), volta para quem abriu. A Galeria usa: depois de
   * trocar de foto dentro do detalhe, o foco volta para a foto atual.
   */
  returnFocus?: () => HTMLElement | null;
};

/*
 * O que o Tab pode alcançar: um controle desligado não recebe foco, e o
 * tabindex="-1" só recebe pelo código.
 */
const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/*
 * Deixa inerte (sem foco, clique nem leitura) tudo o que está fora do
 * diálogo aberto: sobe do diálogo até o <body> e marca os irmãos de cada
 * nível. Assim o leitor de tela também fica preso no dialog, e não só o Tab.
 * Devolve a função que desfaz, tirando a marca só de quem ela pôs.
 */
function makeOutsideInert(element: HTMLElement): () => void {
  const changed: HTMLElement[] = [];
  let node: HTMLElement = element;

  while (node !== document.body && node.parentElement) {
    const parent: HTMLElement = node.parentElement;

    for (const sibling of Array.from(parent.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.inert) continue;
      sibling.inert = true;
      changed.push(sibling);
    }

    node = parent;
  }

  return () => {
    changed.forEach((sibling) => {
      sibling.inert = false;
    });
  };
}

/*
 * O que o Tab alcança dentro do painel. Uma aba escondida ([hidden]) ou
 * inerte (a aba da reserva antes de a estadia valer) não conta: o navegador
 * não a foca, e contá-la como primeira ou última deixava o Tab escapar.
 */
function focusables(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (item) => item.closest("[hidden], [inert]") === null,
  );
}

/* Do último volta ao primeiro, e do primeiro (com Shift) vai ao último. */
function trapTab(event: KeyboardEvent, panel: HTMLElement): void {
  const items = focusables(panel);
  if (items.length === 0) return;
  const first = items[0];
  const last = items[items.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/*
 * O foco de um diálogo modal (painéis laterais e visualizador da suíte):
 * ao abrir, o resto da página fica inerte e o foco vai para `initial`; o Tab
 * fica preso no painel; Esc (ou o "Voltar" do controle) fecha; ao fechar, o
 * foco volta para quem abriu, sem rolar a página.
 *
 * O returnFocus mora num ref, para a versão mais nova valer sem refazer o
 * efeito de abrir.
 */
export function useModalFocus({ open, root, panel, initial, onClose, returnFocus }: ModalFocus): void {
  const returnTo = useRef(returnFocus);

  useEffect(() => {
    returnTo.current = returnFocus;
  });

  useEffect(() => {
    if (!open || !root.current) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const restoreOutside = makeOutsideInert(root.current);
    initial.current?.focus();

    return () => {
      restoreOutside();
      const target = returnTo.current?.() ?? previous;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  }, [open, root, initial]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // O React escuta no próprio document (a raiz do App Router), então o
      // stopPropagation de um filho não chega a este ouvinte. Quem trata o
      // Esc dentro do diálogo (um calendário, um campo) marca preventDefault.
      if (event.defaultPrevented) return;

      if (isBackKey(event)) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && panel.current) trapTab(event, panel.current);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, panel, onClose]);
}
