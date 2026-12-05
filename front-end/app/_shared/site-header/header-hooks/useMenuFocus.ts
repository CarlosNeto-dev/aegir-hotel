"use client";

import { useEffect, type RefObject } from "react";
import { isBackKey } from "@/app/_shared/lib/keyboard";

type MenuFocusOptions = {
  isOpen: boolean;
  /* O que fica dentro da armadilha do Tab: o botão Menu e o menu. */
  containerRef: RefObject<HTMLElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  close: () => void;
  /* Quem recebe o foco quando o menu abre (um seletor dentro do container). */
  initialFocus: string;
  /* A largura em que a pílula de computador aparece e o menu fecha sozinho. */
  desktopQuery: string;
};

/*
 * Os controles que o Tab alcança: os que têm tabIndex -1 (cartões longe do
 * centro no leque) ficam de fora, como os desabilitados.
 */
function tabbable(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>("button, a[href]")).filter(
    (element) => element.tabIndex >= 0 && !element.hasAttribute("disabled"),
  );
}

/*
 * O teclado dos menus do celular (o leque da landing e a lista da conta), num
 * lugar só:
 * - ao abrir, o foco vai para `initialFocus`;
 * - o Voltar (Esc) fecha;
 * - o Tab fica preso entre o botão Menu e o menu;
 * - ao fechar, o foco volta para o botão se estava no menu (ou em lugar
 *   nenhum); se outra coisa já pegou o foco (uma seção, um painel), fica lá;
 * - quando a pílula de computador aparece (janela maior), o menu fecha.
 */
export function useMenuFocus({
  isOpen,
  containerRef,
  buttonRef,
  close,
  initialFocus,
  desktopQuery,
}: MenuFocusOptions): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!isOpen || !container) return;

    container.querySelector<HTMLElement>(initialFocus)?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isBackKey(event)) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;

      const items = tabbable(container);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      const active = document.activeElement;
      if (!active || active === document.body || container.contains(active)) {
        buttonRef.current?.focus();
      }
    };
  }, [isOpen, close, containerRef, buttonRef, initialFocus]);

  useEffect(() => {
    if (!isOpen) return;
    const query = window.matchMedia(desktopQuery);
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) close();
    }
    query.addEventListener("change", closeOnDesktop);
    return () => query.removeEventListener("change", closeOnDesktop);
  }, [isOpen, close, desktopQuery]);
}
