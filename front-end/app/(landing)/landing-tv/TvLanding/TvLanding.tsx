"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import { useCatalog } from "../../landing-layout/CatalogProvider/CatalogProvider";
import TvArc from "../TvArc/TvArc";
import TvIsland from "../TvIsland/TvIsland";
import TvSection from "../TvSection/TvSection";
import { tvChapters } from "../tv-chapters";
import styles from "./TvLanding.module.scss";

// chapter = null: o coverflow das seções. chapter = n: a página da seção n.
// bar = true: o foco subiu para a cápsula Tema/Ajustes (canto de baixo).
type View = { chapter: number | null; index: number; item: number; bar: boolean };

const CAPSULE_BUTTONS = "[data-settings-capsule] button";

function capsuleButtons() {
  return Array.from(document.querySelectorAll<HTMLButtonElement>(CAPSULE_BUTTONS));
}

/*
 * O foco está num botão da cápsula Tema/Ajustes? Pergunta ao próprio foco, e
 * não ao estado view.bar: com Tab ou um clique, o foco chega lá sem passar
 * pelo ▲, e o Enter tem que apertar o botão, e não abrir um capítulo.
 */
function focusInCapsule(): boolean {
  const active = document.activeElement;
  return active instanceof Element && active.closest("[data-settings-capsule]") !== null;
}

/*
 * A landing na TV.
 * - Início: as sete seções num arco curvo. ◀ ▶ escolhe, OK (ou ▼) abre.
 * - Seção: a página do lugar escolhido, com as informações da seção comum.
 *   ◀ ▶ troca o lugar, Voltar (ou ▲) volta para o arco.
 * - "A ilha" tem a página própria: o mapa em tela cheia (TvIsland), com as
 *   mesmas teclas.
 */
export default function TvLanding() {
  const { layer } = usePanels();
  const { data, error, loading, retry } = useCatalog();
  const chapters = useMemo(() => tvChapters({ data, error, loading }), [data, error, loading]);
  const [view, setView] = useState<View>({ chapter: null, index: 0, item: 0, bar: false });

  const chapter = view.chapter === null ? null : chapters[view.chapter];
  const current = chapters[view.index];
  /* O catálogo pode chegar com menos itens do que o índice guardado. */
  const item = chapter ? Math.min(view.item, chapter.items.length - 1) : 0;

  const move = useCallback(
    (step: number) =>
      setView((now) => {
        if (now.chapter === null) {
          return { ...now, index: Math.min(chapters.length - 1, Math.max(0, now.index + step)) };
        }
        const size = chapters[now.chapter].items.length;
        return { ...now, item: Math.min(size - 1, Math.max(0, now.item + step)) };
      }),
    [chapters],
  );

  /* Abrir uma seção com o catálogo em erro tenta buscar de novo. */
  const open = useCallback(() => {
    if (error) retry();
    setView((now) => (now.chapter === null ? { ...now, chapter: now.index, item: 0 } : now));
  }, [error, retry]);

  const close = useCallback(() => setView((now) => ({ ...now, chapter: null })), []);

  // Fase de captura + preventDefault: a rolagem pelo teclado não reage.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (layer || event.altKey || event.ctrlKey || event.metaKey) return;
      const back = isBackKey(event);
      let handled = true;

      if (view.bar || focusInCapsule()) {
        // Na cápsula: ◀ ▶ troca o botão, OK usa (o clique normal do botão),
        // ▼ ou Voltar desce de novo para o arco (e o foco sai da cápsula).
        if (!view.bar) setView((now) => ({ ...now, bar: true }));
        const buttons = capsuleButtons();
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        if (event.key === "ArrowRight") buttons[Math.min(buttons.length - 1, at + 1)]?.focus();
        else if (event.key === "ArrowLeft") buttons[Math.max(0, at - 1)]?.focus();
        else if (event.key === "ArrowDown" || back) {
          (document.activeElement as HTMLElement | null)?.blur();
          setView((now) => ({ ...now, bar: false }));
        } else handled = false;
      } else if (event.key === "ArrowRight") move(1);
      else if (event.key === "ArrowLeft") move(-1);
      else if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") open();
      else if (event.key === "ArrowUp" && view.chapter === null) {
        setView((now) => ({ ...now, bar: true }));
        capsuleButtons()[0]?.focus();
      } else if (back || event.key === "ArrowUp") {
        // No início, o Voltar fica livre para a TV sair do navegador.
        if (view.chapter === null) handled = false;
        else close();
      } else handled = false;

      if (handled) event.preventDefault();
    };

    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [layer, view.chapter, view.bar, move, open, close]);

  const chooseChapter = (index: number) => {
    if (index === view.index) open();
    else setView((now) => ({ ...now, index }));
  };

  return (
    <div
      className={styles.root}
      data-inside={chapter ? "" : undefined}
      data-bar={view.bar ? "" : undefined}
      data-catalog={loading ? "loading" : "ready"}
    >
      <div className={styles.frame}>
        <p className={styles.brand}>Aegir</p>

        {chapter?.id === "ilha" ? (
          <TvIsland
            chapter={chapter}
            number={(view.chapter ?? 0) + 1}
            index={item}
            onChoose={(item) => setView((now) => ({ ...now, item }))}
          />
        ) : chapter ? (
          <TvSection
            chapter={chapter}
            number={(view.chapter ?? 0) + 1}
            index={item}
            onChoose={(item) => setView((now) => ({ ...now, item }))}
          />
        ) : (
          <section className={styles.home} aria-label="Aegir">
            {/* Uma região fixa anuncia só o título a cada ◀ ▶, e não a caixa inteira. */}
            <p className={styles.liveTitle} aria-live="polite">
              {`${current.title} ${current.accent}`}
            </p>
            <div className={styles.copy}>
              <p className={styles.kicker}>{current.kicker}</p>
              <h1 className={styles.title}>
                {current.title} <em>{current.accent}</em>
              </h1>
              <p className={styles.text}>{current.text}</p>
            </div>

            <TvArc
              items={chapters}
              index={view.index}
              onChoose={chooseChapter}
              // Com um painel aberto (Ajustes ao ligar o Modo TV, por exemplo),
              // o arco não puxa o foco; quando ele fecha, o foco volta ao cartão.
              active={!view.bar && !layer}
              labelFor={(item) => `${item.label}: abrir a seção`}
            />
          </section>
        )}

        <p className={styles.hint} aria-hidden="true">
          {chapter ? (
            <>
              <span>◀ ▶ lugares</span>
              <span>Voltar · início</span>
            </>
          ) : (
            <>
              <span>◀ ▶ escolher</span>
              <span>OK abrir</span>
              <span>▲ Tema e Ajustes</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
