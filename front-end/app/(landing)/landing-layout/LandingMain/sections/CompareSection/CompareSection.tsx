"use client";

import { useRef, type CSSProperties } from "react";
import CatalogStatus from "@/app/_shared/catalog/CatalogStatus/CatalogStatus";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import { gsap, ScrollTrigger, useGSAP } from "@/app/_shared/lib/gsap";
import { headerBottom } from "@/app/_shared/lib/header-bottom";
import { isTyping } from "@/app/_shared/lib/keyboard";
import { prefersLessMotion, sceneRun } from "@/app/_shared/lib/motion";
import { CTA, suitePage } from "@/app/_shared/lib/pages";
import { clamp } from "@/app/_shared/lib/scroll-frame";
import { scrollToY } from "@/app/_shared/lib/section-nav";
import { IconChevronLeft, IconChevronRight } from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import { useInView } from "@/app/(landing)/landing-layout/LandingMain/main-hooks/useInView";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import DetailsButton from "@/app/(landing)/landing-layout/LandingMain/main-utils/DetailsButton/DetailsButton";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import SectionHeading from "@/app/(landing)/landing-layout/LandingMain/main-utils/SectionHeading/SectionHeading";
import { compareRows } from "./compare-rows";
import styles from "./CompareSection.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

type CompareSectionProps = {
  catalog: AccommodationTypesResult;
  /* Abre o visualizador da suíte (o estado mora no LandingMain). */
  onOpen: (code: string) => void;
};

/*
 * Os três jeitos de mostrar a fila (o efeito escolhe e escreve data-mode):
 * pin (computador com animação: a rolagem passa os cartões para o lado),
 * carousel (celular até 720px, ou tela baixa demais para o pin: rolagem
 * lateral dentro da fila) e grid (sem animação: grade parada). Sem data-mode
 * (servidor, sem JavaScript) a grade vale.
 */
type Mode = "pin" | "carousel" | "grid";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

/* O título da seção, que também dá nome ao carrossel para o leitor de tela. */
const TITLE: readonly [string, string] = ["Compare as ", "suítes."];

/* Até aqui, celular: carrossel nativo em vez da cena presa. */
const PHONE_MAX = 720;

/* Folga entre o header flutuante e o cabeçalho da cena presa (px). */
const HEADER_GAP = 24;

/*
 * O cartão em foco sobe LIFT px; nos outros só a foto esmaece (até a
 * opacidade PHOTO_DIM), e o texto fica legível para comparar.
 */
const LIFT = 10;

const PHOTO_DIM = 0.72;

/* Cada cartão anda meio passo da régua (sceneRun): a fila é leve e lida rápido. */
const CARD_STEP = 0.5;

/* Tela larga e baixa (a 2560 x 1077): o cabeçalho vira uma coluna à esquerda da fila. */
const WIDE_MIN = 1800;

const WIDE_RATIO = 2;

/* No pin a foto ocupa a altura que sobra, mas não vira uma faixa: no máximo 2,6 : 1. */
const THUMB_RATIO = 2.6;

/* Espera o redimensionamento parar por este tempo antes de decidir se remonta a fila. */
const RESIZE_MS = 200;

/* A curva suave de 0 a 1 (smoothstep): o cartão sobe devagar perto do foco. */
function smooth(value: number): number {
  return value * value * (3 - 2 * value);
}

/*
 * "Compare as suítes": um cartão por tipo de acomodação, lado a lado. A
 * página nunca rola de lado: a fila é cortada pela própria seção.
 */
export default function CompareSection({ catalog, onOpen }: CompareSectionProps) {
  const { ref: rootRef, inView } = useInView<HTMLElement>(0.15);
  const pinRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const lessMotion = useMediaQuery(LESS_MOTION);

  const types = (catalog.data ?? []).map(withDetails);
  const rows = compareRows(types);

  useGSAP(
    () => {
      const section = rootRef.current;
      const pin = pinRef.current;
      const stage = stageRef.current;
      const track = trackRef.current;
      const count = countRef.current;
      const fill = fillRef.current;
      const prev = prevRef.current;
      const next = nextRef.current;
      const live = liveRef.current;
      if (!section || !pin || !stage || !track || !count || !fill || !prev || !next || !live) return;

      const slots = Array.from(track.children) as HTMLElement[];
      const cards = slots.map((slot) => slot.firstElementChild as HTMLElement);
      const thumbs = cards.map((card) => card.querySelector<HTMLElement>("[data-thumb]") as HTMLElement);
      const total = slots.length;
      let mode: Mode | null = null;
      let scene: gsap.core.Tween | null = null;
      let activeIndex = -1;
      let pending = -1;
      let frameId = 0;
      let resizeTimer = 0;
      let lastWidth = window.innerWidth;
      let lastHeight = window.innerHeight;

      const showProgress = (progress: number, index: number) => {
        fill.style.transform = `scaleX(${clamp(progress).toFixed(4)})`;
        if (index === activeIndex) return;
        activeIndex = index;
        count.textContent = `${twoDigits(index + 1)} / ${twoDigits(total)}`;
        slots.forEach((slot, position) => slot.toggleAttribute("data-active", position === index));
      };

      // ---- pin

      const setTop = () => section.style.setProperty("--cp-top", `${headerBottom() + HEADER_GAP}px`);

      const fits = (checkThumbs: boolean) =>
        cards.every((card, index) => {
          if (card.scrollHeight > card.clientHeight + 1) return false;
          const thumb = thumbs[index];
          return !checkThumbs || thumb.offsetHeight * THUMB_RATIO >= thumb.offsetWidth - 1;
        });

      /* A escala dos cartões (--cp-u) sobe até 1vw enquanto o cartão inteiro cabe e a foto não vira faixa. */
      const fitUnit = () => {
        section.style.removeProperty("--cp-u");
        const width = window.innerWidth;
        const height = pin.clientHeight || window.innerHeight;
        section.toggleAttribute("data-wide", width >= WIDE_MIN && width / height >= WIDE_RATIO);

        const low = Math.min(width * 0.01, height * 0.016);
        const high = width * 0.01;
        if (high - low < 0.5) return;
        const put = (unit: number) => section.style.setProperty("--cp-u", `${unit.toFixed(2)}px`);

        put(low);
        if (!fits(true)) {
          section.style.removeProperty("--cp-u");
          return;
        }
        let good = low;
        let bad = high;
        put(high);
        if (fits(true)) good = high;
        else {
          for (let round = 0; round < 8; round += 1) {
            const middle = (good + bad) / 2;
            put(middle);
            if (fits(true)) good = middle;
            else bad = middle;
          }
        }
        put(good);
      };

      /* Quanto a fila anda: do 1º cartão na margem esquerda ao último na direita. */
      const distance = () => {
        const last = slots[total - 1];
        if (!last) return 0;
        const padRight = parseFloat(getComputedStyle(track).paddingRight) || 0;
        return Math.max(0, last.offsetLeft + last.offsetWidth + padRight - stage.clientWidth);
      };

      /* Um passo da régua por cartão que a fila traz ao foco. */
      const pinLength = () => sceneRun(Math.max(1, total - 1) * CARD_STEP);

      /* Antes de cada medição do ScrollTrigger: a escala e a altura da seção (tela + percurso). */
      const setRun = () => {
        if (mode !== "pin") return;
        setTop();
        fitUnit();
        section.style.setProperty("--cp-run", `${pinLength()}px`);
      };

      /* O foco anda com a fila: em 0 é o 1º cartão, em 1 o último. */
      const focusAt = (progress: number) => {
        const position = progress * (total - 1);
        cards.forEach((card, index) => {
          const near = smooth(clamp(1 - Math.abs(index - position)));
          gsap.set(card, { y: -LIFT * near });
          gsap.set(thumbs[index], { opacity: PHOTO_DIM + (1 - PHOTO_DIM) * near });
        });
        showProgress(progress, Math.round(position));
      };

      const setupPin = () => {
        setTop();
        section.dataset.mode = "pin";
        mode = "pin";
        fitUnit();
        if (distance() < 8 || !fits(false)) {
          section.style.removeProperty("--cp-u");
          section.removeAttribute("data-wide");
          return false;
        }

        setRun();
        ScrollTrigger.addEventListener("refreshInit", setRun);
        scene = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            /* O fim é o fim do sticky: dali em diante a seção desce junto com a página. */
            end: "bottom bottom",
            scrub: 0.6,
            invalidateOnRefresh: true,
            onRefresh: () => focusAt(scene ? scene.progress() : 0),
          },
          /* O GSAP já chama onUpdate durante o gsap.to(), antes de scene receber o tween. */
          onUpdate: () => focusAt(scene ? scene.progress() : 0),
        });
        focusAt(0);
        return true;
      };

      const teardownPin = () => {
        ScrollTrigger.removeEventListener("refreshInit", setRun);
        section.style.removeProperty("--cp-run");
        section.style.removeProperty("--cp-u");
        section.style.removeProperty("--cp-top");
        section.removeAttribute("data-wide");
        if (scene) {
          scene.scrollTrigger?.kill(true);
          scene.kill();
          scene = null;
        }
        gsap.set(track, { clearProps: "transform" });
        gsap.set(cards, { clearProps: "transform" });
        gsap.set(thumbs, { clearProps: "opacity" });
      };

      /* Tab num cartão fora da tela: a página desliza até a posição da cena que mostra o cartão. */
      const onFocusIn = (event: FocusEvent) => {
        const trigger = scene?.scrollTrigger;
        const target = event.target;
        if (mode !== "pin" || !trigger || !(target instanceof Element) || !target.matches(":focus-visible")) return;
        const slot = target.closest("li");
        if (!slot) return;

        const box = stage.getBoundingClientRect();
        const rect = slot.getBoundingClientRect();
        if (rect.left >= box.left - 1 && rect.right <= box.right + 1) return;

        const index = slots.indexOf(slot);
        scrollToY(trigger.start + (index / Math.max(1, total - 1)) * (trigger.end - trigger.start));
      };

      // ---- carrossel

      const carouselIndex = () => {
        const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
        const left = track.scrollLeft;
        let best = 0;
        let bestGap = Infinity;
        slots.forEach((slot, index) => {
          const gap = Math.abs(slot.offsetLeft - padLeft - left);
          if (gap < bestGap) {
            bestGap = gap;
            best = index;
          }
        });
        /* No fim da rolagem, o último é o ativo (ele pode não encostar à esquerda). */
        return left >= track.scrollWidth - track.clientWidth - 2 ? total - 1 : best;
      };

      const updateCarousel = () => {
        if (mode !== "carousel") return;
        const room = track.scrollWidth - track.clientWidth;
        const index = carouselIndex();
        if (index === pending) pending = -1;
        showProgress(room > 0 ? track.scrollLeft / room : 1, index);
        prev.setAttribute("aria-disabled", String(track.scrollLeft <= 1));
        next.setAttribute("aria-disabled", String(track.scrollLeft >= room - 1));
      };

      const onTrackScroll = () => {
        if (frameId) return;
        frameId = requestAnimationFrame(() => {
          frameId = 0;
          updateCarousel();
        });
      };

      const onTrackScrollEnd = () => {
        pending = -1;
      };

      /* Toques rápidos somam: o próximo passo parte do destino do anterior, sem esperar a rolagem. */
      const step = (delta: number, moveFocus: boolean) => {
        const from = pending >= 0 ? pending : Math.max(0, activeIndex);
        const index = clamp(from + delta, 0, total - 1);
        if (index === from) return;
        pending = index;
        const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;

        track.scrollTo({ left: slots[index].offsetLeft - padLeft, behavior: prefersLessMotion() ? "auto" : "smooth" });
        if (moveFocus) slots[index].querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
        live.textContent = `${twoDigits(index + 1)} / ${twoDigits(total)}: ${types[index]?.name ?? ""}`;
      };

      const onArrow = (event: MouseEvent) => {
        const button = event.currentTarget as HTMLButtonElement;
        if (mode !== "carousel" || button.getAttribute("aria-disabled") === "true") return;
        step(button === prev ? -1 : 1, false);
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (mode !== "carousel" || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        if (isTyping(event.target)) return;
        event.preventDefault();
        const inCard = event.target instanceof Element && Boolean(event.target.closest("li"));
        step(event.key === "ArrowLeft" ? -1 : 1, inCard);
      };

      const setupCarousel = () => {
        section.dataset.mode = "carousel";
        mode = "carousel";
        stage.setAttribute("role", "region");
        stage.setAttribute("aria-roledescription", "carrossel");
        stage.setAttribute("aria-label", TITLE.join(""));
        activeIndex = -1;
        pending = -1;
        track.scrollLeft = 0;
        updateCarousel();
      };

      const teardownCarousel = () => {
        ["role", "aria-roledescription", "aria-label"].forEach((name) => stage.removeAttribute(name));
        track.scrollLeft = 0;
      };

      // ---- escolher o modo

      const wantedMode = (): Mode => {
        if (prefersLessMotion()) return "grid";
        return window.innerWidth <= PHONE_MAX ? "carousel" : "pin";
      };

      const apply = () => {
        if (mode === "pin") teardownPin();
        if (mode === "carousel") teardownCarousel();
        activeIndex = -1;

        const wanted = wantedMode();
        if (wanted === "pin" && setupPin()) return;
        if (wanted !== "grid") setupCarousel();
        else {
          section.dataset.mode = "grid";
          mode = "grid";
        }
      };

      /* Mudou a largura (ou a altura, fora do carrossel: o pin pode deixar de caber)? Monta de novo. */
      const onResize = () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          const width = window.innerWidth;
          const height = window.innerHeight;
          const widthChanged = width !== lastWidth;
          const heightChanged = Math.abs(height - lastHeight) > 1 && mode !== "carousel";
          lastWidth = width;
          lastHeight = height;
          if (!widthChanged && !heightChanged && wantedMode() === mode) return;
          apply();
          ScrollTrigger.refresh();
        }, RESIZE_MS);
      };

      if (total > 0) apply();
      /* A altura desta seção mudou (cartões, pin): os gatilhos de baixo medem de novo, na ordem da página. */
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      section.addEventListener("focusin", onFocusIn);
      section.addEventListener("keydown", onKeyDown);
      prev.addEventListener("click", onArrow);
      next.addEventListener("click", onArrow);
      track.addEventListener("scroll", onTrackScroll, { passive: true });
      track.addEventListener("scrollend", onTrackScrollEnd);
      window.addEventListener("resize", onResize);

      return () => {
        if (mode === "pin") teardownPin();
        if (mode === "carousel") teardownCarousel();
        mode = null;
        delete section.dataset.mode;
        slots.forEach((slot) => slot.removeAttribute("data-active"));
        cancelAnimationFrame(frameId);
        window.clearTimeout(resizeTimer);
        section.removeEventListener("focusin", onFocusIn);
        section.removeEventListener("keydown", onKeyDown);
        prev.removeEventListener("click", onArrow);
        next.removeEventListener("click", onArrow);
        track.removeEventListener("scroll", onTrackScroll);
        track.removeEventListener("scrollend", onTrackScrollEnd);
        window.removeEventListener("resize", onResize);
      };
    },
    /* Remonta quando o catálogo muda (chegou, falhou, "Tentar novamente") ou o movimento reduzido liga/desliga. */
    { scope: rootRef, dependencies: [catalog.data, catalog.error, lessMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      className={styles.root}
      data-seam-fill=""
      data-in-view={inView ? "" : undefined}
      data-cue-off
      aria-labelledby="compare-title"
    >
      <div ref={pinRef} className={styles.pin}>
        <div className={styles.head}>
          <SectionHeading
            id="compare-title"
            kicker="Lado a lado"
            title={TITLE}
            note="Valores por noite, para duas pessoas, com café da manhã e taxas incluídos."
          />
        </div>

        {types.length === 0 && (
          <div className={styles.status}>
            <CatalogStatus catalog={catalog} />
          </div>
        )}

        <div className={styles.meta} hidden={types.length === 0}>
          <span ref={countRef} className={styles.count} aria-hidden="true" />
          <span className={styles.line} aria-hidden="true">
            <span ref={fillRef} className={styles.fill} />
          </span>
          <div className={styles.nav}>
            <button ref={prevRef} type="button" className={styles.arrow} aria-label="Suíte anterior" aria-disabled="true">
              <IconChevronLeft />
            </button>
            <button ref={nextRef} type="button" className={styles.arrow} aria-label="Próxima suíte">
              <IconChevronRight />
            </button>
          </div>
        </div>

        <div ref={stageRef} className={styles.stage}>
          <ul ref={trackRef} className={styles.track}>
            {types.map((type, index) => (
              <li key={type.code} className={styles.slot} style={{ "--i": index } as CSSProperties}>
                <article className={styles.card} aria-labelledby={`compare-${type.code}`}>
                  <span className={styles.thumb} data-thumb>
                    <PhotoFragment
                      className={styles.photo}
                      src={type.photoUrl}
                      shard={type.details?.shard ?? shardFor(index)}
                      alt=""
                      sizes="(max-width: 720px) 84vw, 30vw"
                    />
                  </span>
                  <div className={styles.cardHead}>
                    <span className={styles.kicker}>
                      {twoDigits(index + 1)}
                      {type.details && ` · ${type.details.kicker}`}
                    </span>
                    <h3 id={`compare-${type.code}`} className={styles.name}>
                      {type.name}
                    </h3>
                  </div>
                  <dl className={styles.rows}>
                    {rows.map((row) => (
                      <div key={row.label} className={styles.row}>
                        <dt>{row.label}</dt>
                        <dd>{row.values[index]}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className={styles.foot}>
                    <p className={styles.price}>
                      <span className={styles.priceLabel}>Diária</span>
                      <span className={styles.rate}>{formatPrice(type.nightlyRate)}</span>
                    </p>
                    <CurtainLink href={suitePage(type.code)} label={type.name} className={styles.book}>
                      {CTA.label}
                      <span className={styles.hidden}>: {type.name}</span>
                    </CurtainLink>
                    <div className={styles.more}>
                      <DetailsButton name={type.name} onOpen={() => onOpen(type.code)} />
                    </div>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>

        <p ref={liveRef} className={styles.hidden} aria-live="polite" />
      </div>
    </section>
  );
}
