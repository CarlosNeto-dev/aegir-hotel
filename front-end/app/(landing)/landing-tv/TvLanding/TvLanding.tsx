"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useIdleHint } from "@/app/_shared/lib/device/useIdleHint";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { CTA } from "@/app/_shared/lib/pages";
import { usePanels } from "@/app/_shared/panels/PanelProvider/PanelProvider";
import HeaderAccount from "@/app/_shared/site-header/header-utils/HeaderAccount/HeaderAccount";
import { useCatalog } from "../../landing-layout/CatalogProvider/CatalogProvider";
import TvArc from "../TvArc/TvArc";
import TvIsland from "../TvIsland/TvIsland";
import TvSection from "../TvSection/TvSection";
import { tvChapters } from "../tv-chapters";
import { scrollPage } from "../tv-scroll";
import styles from "./TvLanding.module.scss";

// chapter = null: o coverflow das seções. chapter = n: a página da seção n.
// bar = true: o foco subiu para a barra (Reservar, conta, Tema e Ajustes).
type View = { chapter: number | null; index: number; item: number; bar: boolean };

/*
 * A barra do controle, na ordem do ◀ ▶: Reservar e a conta (canto de cima)
 * e depois a cápsula Tema/Ajustes (canto de baixo). Um grupo só, como uma
 * barra de ferramentas. A ordem é montada aqui, e não a do documento: a
 * cápsula mora fora do TvLanding e pode vir antes dele no HTML.
 */
function barControls(): HTMLElement[] {
  const all = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector));
  return [...all("[data-tv-top] a, [data-tv-top] button"), ...all("[data-settings-capsule] button")];
}

/*
 * O foco está num controle da barra? Pergunta ao próprio foco, e não ao
 * estado view.bar: com Tab ou um clique, o foco chega lá sem passar pelo ▲,
 * e o Enter tem que apertar o botão, e não abrir um capítulo.
 */
function focusInBar(): boolean {
  const active = document.activeElement;
  return active instanceof Element && active.closest("[data-tv-top], [data-settings-capsule]") !== null;
}

/* As caixas da página aberta que rolam com ▼ ▲ (TvSection ou o cartão do TvIsland), na ordem da tela. */
function pageText(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-tv-scroll]"));
}

/*
 * A landing na TV.
 * - Início: as sete seções num arco curvo. ◀ ▶ escolhe, OK (ou ▼) abre.
 * - Seção: a página do lugar escolhido, com as informações da seção comum.
 *   ◀ ▶ troca o lugar, Voltar (ou ▲) volta para o arco. Quando o texto não
 *   cabe (texto Grande ou Maior), ▼ ▲ rolam o texto primeiro.
 * - "A ilha" tem a página própria: o mapa em tela cheia (TvIsland), com as
 *   mesmas teclas.
 * - A dica das teclas some na primeira tecla e volta depois de um tempo
 *   parado (useIdleHint), como na página da suíte.
 */
export default function TvLanding() {
  const { layer } = usePanels();
  const hintShown = useIdleHint();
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

      if (view.bar || focusInBar()) {
        // Na barra: ◀ ▶ troca o controle, OK usa (o clique normal dele),
        // ▼ ou Voltar desce de novo para o arco (e o foco sai da barra).
        if (!view.bar) setView((now) => ({ ...now, bar: true }));
        const buttons = barControls();
        const at = buttons.indexOf(document.activeElement as HTMLElement);
        if (event.key === "ArrowRight") buttons[Math.min(buttons.length - 1, at + 1)]?.focus();
        else if (event.key === "ArrowLeft") buttons[Math.max(0, at - 1)]?.focus();
        else if (event.key === "ArrowDown" || back) {
          (document.activeElement as HTMLElement | null)?.blur();
          setView((now) => ({ ...now, bar: false }));
        } else handled = false;
      } else if (event.key === "ArrowRight") move(1);
      else if (event.key === "ArrowLeft") move(-1);
      else if (view.chapter !== null && event.key === "ArrowDown") scrollPage(pageText(), 1);
      else if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") open();
      else if (event.key === "ArrowUp" && view.chapter === null) {
        setView((now) => ({ ...now, bar: true }));
        barControls()[0]?.focus();
      } else if (event.key === "ArrowUp" && scrollPage(pageText(), -1)) {
        // O texto ainda tinha linhas acima: o ▲ subiu o texto, e não saiu da seção.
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

        {/* Só no início: dentro de uma seção o ▲ volta para o arco. */}
        {!chapter && (
          <div className={styles.top} data-tv-top="">
            <Link href={CTA.href} className={styles.cta}>
              {CTA.label}
            </Link>
            <HeaderAccount variant="tv" />
          </div>
        )}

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

        <p className={styles.hint} aria-hidden="true" data-hidden={hintShown ? undefined : ""}>
          {chapter ? (
            <>
              <span>◀ ▶ lugares</span>
              <span>Voltar · início</span>
            </>
          ) : (
            <>
              <span>◀ ▶ escolher</span>
              <span>OK abrir</span>
              <span>▲ Reservar, conta e ajustes</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
