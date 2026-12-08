"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { takeTvBookingRequest, type TvBookingRequest } from "@/app/_shared/lib/device/tv-booking-request";
import { useIdleHint } from "@/app/_shared/lib/device/useIdleHint";
import { isBackKey } from "@/app/_shared/lib/keyboard";
import { CTA } from "@/app/_shared/lib/pages";
import { usePanels } from "@/app/_shared/panels/PanelProvider/usePanels";
import HeaderAccount from "@/app/_shared/site-header/header-utils/HeaderAccount/HeaderAccount";
import { resolveSuite } from "@/app/_shared/booking/booking-utils/booking-state";
import { useBookingState } from "@/app/_shared/booking/booking-hooks/useBookingState";
import { useCatalog } from "@/app/_shared/catalog/CatalogProvider/useCatalog";
import TvArc from "@/app/(landing)/landing-tv/TvArc/TvArc";
import TvBooking from "@/app/(landing)/landing-tv/TvBooking/TvBooking";
import TvIsland from "@/app/(landing)/landing-tv/TvIsland/TvIsland";
import TvSection from "@/app/(landing)/landing-tv/TvSection/TvSection";
import { tvChapters } from "@/app/(landing)/landing-tv/tv-chapters";
import { scrollPage } from "@/app/(landing)/landing-tv/tv-scroll";
import styles from "./TvLanding.module.scss";

/*
 * chapter = null: o coverflow das seções. chapter = n: a página da seção n.
 * bar = true: o foco subiu para a barra (Reservar, conta, Tema e Ajustes).
 * booking = true: o modo reserva da suíte (o capítulo "Onde dormir" fica
 * guardado em chapter, para o Voltar).
 */
type View = { chapter: number | null; index: number; item: number; bar: boolean; booking: boolean };

/* O capítulo das suítes e o item de aviso dele (catálogo carregando, com erro ou vazio). */
const SUITES = "suites";
const NOTICE = "catalogo";

/* O texto do botão de ação da página de uma suíte, que faz o mesmo que o OK. */
const BOOK_LABEL = "Reservar esta suíte";

/* As teclas que contam como OK: Enter e espaço. */
function isOkKey(event: KeyboardEvent): boolean {
  return event.key === "Enter" || event.key === " ";
}

/*
 * Algo do modo reserva está aberto (gaveta, lista de suítes, calendário)? O
 * Voltar é dele primeiro. Pergunta à tela, e não a quem ouviu a tecla: este
 * ouvinte roda antes (captura), com o aberto ainda aberto. Um diálogo dentro
 * de [inert] não conta: é o calendário que fecha em sanfona e fica montado até
 * o fim da animação.
 */
function bookingHasOpen(): boolean {
  if (document.querySelector('[data-tv-booking] [aria-expanded="true"]')) return true;
  const dialogs = document.querySelectorAll("[data-tv-booking] [role='dialog']");
  return Array.from(dialogs).some((dialog) => !dialog.closest("[inert]"));
}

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
 * - "Onde dormir": OK numa suíte abre o modo reserva dela aqui mesmo
 *   (TvBooking), sem trocar de página. Lá as setas são do useSpatialKeys;
 *   o Voltar fecha o que estiver aberto e depois volta a "Onde dormir", na
 *   suíte da reserva. O "Reservar" de cima abre "Onde dormir".
 * - A dica das teclas some na primeira tecla e volta depois de um tempo
 *   parado (useIdleHint), como na página da suíte.
 */
export default function TvLanding() {
  const { layer } = usePanels();
  const hintShown = useIdleHint();
  const { data, error, loading, retry } = useCatalog();
  const chapters = useMemo(() => tvChapters({ data, error, loading }), [data, error, loading]);
  const suites = useMemo(() => (data ? data.map(withDetails) : null), [data]);
  const booking = useBookingState(suites, null);
  const [view, setView] = useState<View>({ chapter: null, index: 0, item: 0, bar: false, booking: false });

  const suitesAt = chapters.findIndex((entry) => entry.id === SUITES);
  const chapter = view.chapter === null ? null : chapters[view.chapter];
  const current = chapters[view.index];
  /* O catálogo pode chegar com menos itens do que o índice guardado. */
  const item = chapter ? Math.min(view.item, chapter.items.length - 1) : 0;
  const itemId = chapter?.items[item]?.id;
  /* Só uma suíte de verdade abre o modo reserva; o aviso do catálogo não. */
  const canBook =
    !view.booking && chapter?.id === SUITES && itemId !== NOTICE && (suites?.some((s) => s.code === itemId) ?? false);
  const inBooking = view.booking && booking.suite !== null;

  /* O item de uma suíte em "Onde dormir" (0 se ela não estiver lá). */
  const itemOf = useCallback(
    (code: string | undefined) => Math.max(0, chapters[suitesAt]?.items.findIndex((entry) => entry.id === code) ?? 0),
    [chapters, suitesAt],
  );

  /* OK (ou o botão da página) numa suíte de "Onde dormir": abre o modo reserva dela. */
  const enterBooking = useCallback(() => {
    if (!canBook || !itemId) return;
    booking.onSuite(itemId);
    setView((now) => ({ ...now, booking: true, bar: false }));
  }, [canBook, itemId, booking]);

  /* Voltar do modo reserva: "Onde dormir" aberto na suíte que estava sendo reservada. */
  const leaveBooking = useCallback(() => {
    const at = itemOf(booking.suite?.code);
    setView((now) => ({ ...now, booking: false, chapter: suitesAt, index: suitesAt, item: at }));
  }, [itemOf, booking.suite, suitesAt]);

  /* O "Reservar" de cima: abre "Onde dormir", na última suíte da reserva (ou na primeira). */
  const openSuites = useCallback(() => {
    if (suitesAt === -1) return;
    if (error) retry();
    (document.activeElement as HTMLElement | null)?.blur();
    const at = itemOf(booking.suite?.code);
    setView((now) => ({ ...now, chapter: suitesAt, index: suitesAt, item: at, bar: false }));
  }, [suitesAt, error, retry, itemOf, booking.suite]);

  /*
   * Quem chegou por /acomodacoes ou pela página de uma suíte (TvRedirect)
   * deixou um pedido. Ele é lido uma vez, ao montar; um segundo efeito de
   * montagem (StrictMode) lê vazio e não apaga o que já foi guardado.
   */
  const requestRef = useRef<TvBookingRequest | null>(null);
  useEffect(() => {
    const request = takeTvBookingRequest();
    if (request) requestRef.current = request;
  }, []);

  /*
   * O pedido de uma suíte espera o catálogo (um código que não existe cai na
   * primeira, como no endereço); sem código, ou com o catálogo em erro, abre
   * "Onde dormir", que mostra o aviso.
   */
  const { onSuite } = booking;
  useEffect(() => {
    const request = requestRef.current;
    if (!request || suitesAt === -1) return;
    if (request.code !== null && !suites && !error) return;
    requestRef.current = null;

    const target = request.code !== null && suites ? resolveSuite(suites, request.code) : null;
    if (target) onSuite(target.code);
    setView((now) => ({
      ...now,
      chapter: suitesAt,
      index: suitesAt,
      item: itemOf(target?.code),
      bar: false,
      booking: target !== null,
    }));
  }, [suites, error, suitesAt, itemOf, onSuite]);

  /* ◀ ▶: troca a seção no arco, ou o item dentro da seção aberta, sem passar das pontas. */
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

  /* Fase de captura + preventDefault: a rolagem pelo teclado não reage. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (layer || event.altKey || event.ctrlKey || event.metaKey) return;
      const back = isBackKey(event);
      let handled = true;

      if (inBooking) {
        // No modo reserva as setas e o OK são do useSpatialKeys (TvBooking);
        // aqui só o Voltar, quando nada dentro dele está aberto.
        if (!back || bookingHasOpen()) return;
        leaveBooking();
      } else if (view.bar || focusInBar()) {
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
      else if (view.chapter !== null && isOkKey(event)) {
        if (canBook) enterBooking();
      } else if (isOkKey(event) || event.key === "ArrowDown") open();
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
  }, [layer, view.chapter, view.bar, inBooking, canBook, move, open, close, enterBooking, leaveBooking]);

  /* Um clique no cartão já escolhido abre a seção; em outro, só passa a escolher ele. */
  const chooseChapter = (index: number) => {
    if (index === view.index) open();
    else setView((now) => ({ ...now, index }));
  };

  return (
    <div
      className={styles.root}
      data-inside={chapter && !inBooking ? "" : undefined}
      data-booking={inBooking ? "" : undefined}
      data-bar={view.bar ? "" : undefined}
      data-catalog={loading ? "loading" : "ready"}
    >
      {/* Antes do quadro: a marca e a dica das teclas ficam por cima da foto. */}
      {inBooking && booking.suite && <TvBooking {...booking} suite={booking.suite} />}

      <div className={styles.frame}>
        <p className={styles.brand}>Aegir</p>

        {/* Só no início: dentro de uma seção o ▲ volta para o arco. */}
        {!chapter && (
          <div className={styles.top} data-tv-top="">
            <button type="button" className={styles.cta} onClick={openSuites}>
              {CTA.label}
            </button>
            <HeaderAccount variant="tv" />
          </div>
        )}

        {inBooking ? null : chapter?.id === "ilha" ? (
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
            action={canBook ? { label: BOOK_LABEL, onPress: enterBooking } : undefined}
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

        {/*
          A linha das teclas fica sempre na tela e para o leitor de tela: a
          primeira tecla só a aquieta (data-quiet), e o tempo parado a acende.
          Com um painel aberto, ela diz como fechar.
        */}
        <p className={styles.hint} data-tv-hint="" data-quiet={hintShown ? undefined : ""}>
          {layer ? (
            <>
              <span>▲▼ mover</span>
              <span>OK escolher</span>
              <span>Voltar fecha</span>
            </>
          ) : inBooking ? (
            <>
              <span>▲▼◀▶ mover</span>
              <span>OK escolher</span>
              <span>OK segurado: reservar</span>
              <span>Voltar · Onde dormir</span>
            </>
          ) : canBook ? (
            <>
              <span>◀ ▶ suítes</span>
              <span>OK reservar</span>
              <span>Voltar · início</span>
            </>
          ) : chapter ? (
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
