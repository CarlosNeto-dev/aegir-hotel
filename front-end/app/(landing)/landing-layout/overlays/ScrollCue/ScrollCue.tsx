"use client";

import { useEffect, useRef, useState } from "react";
import { usePointerKind } from "@/app/_shared/lib/device/usePointerKind";
import { onScrollFrame } from "@/app/_shared/lib/scroll-frame";
import { scrollToY } from "@/app/_shared/lib/section-nav";
import { LOADER_DONE } from "@/app/_shared/overlays/SiteLoader/site-loader-script";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { cueBlocked } from "./cue-blocked";
import styles from "./ScrollCue.module.scss";

/* Quanto tempo sem mexer até o botão aparecer. */
const IDLE_MS = 4000;

/* A capa anda sozinha (a roda gira): enquanto visível, o botão confere o que tem embaixo a cada 300 ms. */
const WATCH_MS = 300;

/* Quanto a página pode ter andado e ainda contar como "no topo". */
const TOP_GAP = 4;

/* O que conta como "a pessoa mexeu": esconde o botão e reinicia o relógio. */
const WAKE_EVENTS = ["scroll", "wheel", "touchstart", "keydown", "pointerdown"] as const;

/* A página está na capa? O botão só existe ali. */
function atTop() {
  return window.scrollY <= TOP_GAP;
}

/*
 * A tela de carregamento já saiu? Vale a marca no <html> ou a falta da
 * própria tela.
 */
function loaderFinished() {
  return (
    document.documentElement.dataset.siteLoader === LOADER_DONE ||
    !document.querySelector("[data-loader-screen]")
  );
}

/*
 * O botão "Role para baixo", só na capa: com a página parada no topo, logo
 * que a tela de carregamento sai e depois de 4 segundos sem mexer. Qualquer
 * atividade esconde e reinicia o relógio; fora do topo ele nunca aparece.
 * Também nunca fica por cima de texto, foto ou controle (cue-blocked.ts): se
 * algo chega por baixo, ele sai e tenta de novo depois.
 */
export default function ScrollCue() {
  const { layer } = usePanels();
  const kind = usePointerKind();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  const shown = visible && !layer;

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    let timer = 0;
    let watch = 0;
    let showing = false;
    let started = false;
    let stopFrames = () => {};

    const toggle = (next: boolean) => {
      if (showing === next) return;
      showing = next;
      setVisible(next);
      window.clearInterval(watch);
      if (next) watch = window.setInterval(recheck, WATCH_MS);
    };

    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(show, IDLE_MS);
    };

    const show = () => {
      if (!atTop()) return;
      const blocked = cueBlocked(button);
      toggle(!blocked);
      if (blocked) arm();
    };

    /* Visível e a tela mudou embaixo dele (rolagem, resize, a roda girando). */
    const recheck = () => {
      if (!showing) return;
      if (!atTop()) {
        toggle(false);
      } else if (cueBlocked(button)) {
        toggle(false);
        arm();
      }
    };

    /*
     * Apertar o próprio botão não conta como "a pessoa mexeu". O Tab também
     * não: ele só anda o foco, e se escondesse o botão, o teclado nunca o
     * alcançaria (ele fica inert enquanto escondido).
     */
    const wake = (event: Event) => {
      if (button.contains(event.target as Node)) return;
      if (event instanceof KeyboardEvent && event.key === "Tab") return;
      toggle(false);
      arm();
    };

    const start = () => {
      if (started) return;
      started = true;
      show();
      arm();
      WAKE_EVENTS.forEach((name) => window.addEventListener(name, wake, { passive: true }));
      window.addEventListener("pointermove", arm, { passive: true });
      stopFrames = onScrollFrame(recheck);
    };

    const watcher = new MutationObserver(() => {
      if (!loaderFinished()) return;
      watcher.disconnect();
      start();
    });

    if (loaderFinished()) start();
    else watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-loader"] });

    return () => {
      watcher.disconnect();
      window.clearTimeout(timer);
      window.clearInterval(watch);
      stopFrames();
      WAKE_EVENTS.forEach((name) => window.removeEventListener(name, wake));
      window.removeEventListener("pointermove", arm);
    };
  }, []);

  const go = () => {
    setVisible(false);
    scrollToY(window.scrollY + window.innerHeight * 0.85);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.root}
      data-shown={shown ? "" : undefined}
      data-kind={kind === "touch" ? "touch" : "mouse"}
      inert={!shown}
      onClick={go}
      aria-label="Role para baixo"
    >
      {/* Celular e tablet (toque): uma linha fina com um brilho escorrendo. */}
      <span className={styles.touch} aria-hidden="true">
        <span className={styles.label}>Role</span>
        <span className={styles.line} />
      </span>

      {/* Computador (mouse): o mouse com a rodinha descendo. */}
      <span className={styles.mouse} aria-hidden="true">
        <span className={styles.mouseBody} />
        <span className={styles.label}>Role para baixo</span>
      </span>
    </button>
  );
}
