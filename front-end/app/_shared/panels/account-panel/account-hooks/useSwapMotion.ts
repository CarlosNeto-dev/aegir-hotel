"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import {
  centerOf,
  freeze,
  imagesReady,
  originIn,
  playEnter,
  playLeave,
  quietMotion,
  type SwapKind,
} from "../account-utils/swap-motion";

/*
 * enter: o novo entra por cima do velho, que esmaece embaixo.
 * leave: o velho sai por cima do novo, encolhendo para o botão que o abriu.
 */
export type SwapMode = "enter" | "leave";

type Plan = { origin: Element | null; mode: SwapMode };

export type SwapMotion<T extends HTMLElement> = {
  target: RefObject<T | null>;
  under: RefObject<T | null>;
  over: RefObject<T | null>;
  prepare: (origin: Element | null | undefined, mode: SwapMode) => void;
  cancel: () => void;
};

/*
 * A troca suave de uma parte do painel (a capa, a foto, os cards e a
 * escolha). O que está na tela vira uma cópia parada numa camada (under,
 * atrás; over, na frente) ANTES de o React trocar o conteúdo; quando
 * `trigger` muda, o novo entra e a cópia sai (esmaecendo, nos cards; por
 * baixo do novo, já coberta, na capa e na foto). Um clique no meio da
 * troca congela o que se vê naquele quadro: nada pula nem pisca. Com
 * waitForImages, o novo só entra quando as fotos dele já podem ser
 * desenhadas; até lá, a cópia do velho fica.
 */
export function useSwapMotion<T extends HTMLElement>(
  trigger: unknown,
  kind: SwapKind,
  { waitForImages = false }: { waitForImages?: boolean } = {},
): SwapMotion<T> {
  const target = useRef<T>(null);
  const under = useRef<T>(null);
  const over = useRef<T>(null);
  const plan = useRef<Plan | null>(null);
  const waiting = useRef<HTMLElement[]>([]);
  const turn = useRef(0);

  const still = useCallback(() => {
    turn.current += 1;
    const element = target.current;
    if (!element) return;
    // Sem a Web Animations API (navegador antigo) não há o que parar.
    if (typeof element.getAnimations === "function") {
      element.getAnimations().forEach((animation) => animation.cancel());
    }
    element.style.removeProperty("opacity");
  }, []);

  const prepare = useCallback(
    (origin: Element | null | undefined, mode: SwapMode) => {
      const element = target.current;
      const layer = mode === "enter" ? under.current : over.current;
      if (!element || !layer) return;

      waiting.current.push(freeze(element, layer));
      still();
      plan.current = { origin: origin ?? null, mode };
    },
    [still],
  );

  const cancel = useCallback(() => {
    plan.current = null;
    still();
    waiting.current.forEach((copy) => copy.remove());
    waiting.current = [];
  }, [still]);

  useLayoutEffect(() => {
    const next = plan.current;
    const element = target.current;
    plan.current = null;
    if (!next || !element) return;

    const copies = waiting.current;
    if (typeof element.animate !== "function") {
      copies.forEach((copy) => copy.remove());
      waiting.current = [];
      return;
    }

    const id = turn.current;
    const quiet = quietMotion();
    const at = next.origin?.isConnected ? centerOf(next.origin) : centerOf(element);

    if (next.mode === "leave") {
      waiting.current = [];
      copies.forEach((copy) => playLeave(copy, originIn(copy.getBoundingClientRect(), at), quiet));
      return;
    }

    const origin = originIn(element.getBoundingClientRect(), at);
    element.style.opacity = "0";
    const ready = waitForImages ? imagesReady(element) : Promise.resolve();
    void ready.then(() => {
      if (turn.current !== id) return;
      const old = waiting.current;
      const enter = playEnter(element, kind, origin, quiet);

      // Os cards e a escolha não se cobrem inteiros: o velho esmaece, senão sobraria embaixo.
      if (kind === "view") {
        waiting.current = [];
        old.forEach((copy) => playLeave(copy, null, quiet));
        return;
      }

      /*
       * A capa e a foto nova cobrem a parte inteira: o velho fica parado
       * por baixo e só sai quando o novo acabou de entrar. Uma troca
       * interrompida deixa as cópias na fila, e a próxima as leva.
       */
      enter.finished
        .then(() => {
          if (turn.current !== id) return;
          old.forEach((copy) => copy.remove());
          waiting.current = waiting.current.filter((copy) => !old.includes(copy));
        })
        .catch(() => undefined);
    });
  }, [trigger, kind, waitForImages]);

  // O painel fechou no meio de uma troca: nada mais anda depois disso.
  useLayoutEffect(() => still, [still]);

  return { target, under, over, prepare, cancel };
}
