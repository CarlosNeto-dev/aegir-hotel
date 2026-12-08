"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { PHOTOS } from "@/app/_shared/lib/data/photos";
import { PLACE_NOTES } from "@/app/_shared/lib/data/place-notes";
import { useModalFocus } from "@/app/_shared/lib/dialog/useModalFocus";
import { gsap } from "@/app/_shared/lib/gsap";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { holdScroll } from "@/app/_shared/lib/section-nav";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
} from "@/app/_shared/site-header/header-utils/HeaderIcons/HeaderIcons";
import GalleryPaper from "@/app/(landing)/landing-layout/LandingMain/sections/GallerySection/GalleryPaper/GalleryPaper";
import styles from "./GalleryDetail.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

/* Quem representa a foto na página agora: a cópia na mesa ou na grade. */
export type DetailSource = {
  el: HTMLElement;
  button: HTMLElement;
  /* Rotação e escala da cópia na tela (a mesa gira e encolhe as cópias). */
  r: number;
  s: number;
};

type GalleryDetailProps = {
  /* A foto aberta; null = fechado. */
  index: number | null;
  getSource: (index: number) => DetailSource | null;
  /* Esconde a cópia de origem enquanto a do detalhe voa (null mostra de novo). */
  onAway: (button: HTMLElement | null) => void;
  onStep: (index: number) => void;
  onClose: () => void;
  /* O voo de volta acabou. */
  onClosed: () => void;
};

const COUNT = PHOTOS.length;

/* Quanto o dedo precisa andar na foto, na horizontal, para trocar de foto. */
const SWIPE_PX = 48;

/* A espera entre esvaziar o status e escrever o texto novo nele. */
const SAY_DELAY_MS = 80;

/* Uma seta antes disso já é uma troca rápida: a foto troca parada, sem esmaecer. */
const QUICK_STEP_MS = 500;

const TEXT = {
  back: "Voltar para a mesa",
  prev: "Anterior",
  next: "Próxima",
} as const;

/* O centro e a largura da cópia na tela, com a rotação que ela tem. */
function rectOf(source: DetailSource) {
  const box = source.el.getBoundingClientRect();
  return {
    cx: box.left + box.width / 2,
    cy: box.top + box.height / 2,
    w: source.el.offsetWidth * source.s,
    r: source.r,
  };
}

/*
 * A cópia de destino está na janela, ou perto dela? Só aí a foto volta
 * voando; senão ela some esmaecendo.
 */
function onScreen(rect: ReturnType<typeof rectOf>): boolean {
  return rect.cy > -rect.w * 0.3 && rect.cy < window.innerHeight + rect.w * 0.3;
}

/*
 * O detalhe da Galeria: a cópia escolhida sobe da mesa até o centro, com a
 * legenda ao lado. Abre por portal no <body>; o resto da página fica inerte.
 * Setas e o arrasto na foto trocam de foto; Esc ou "Voltar" fecham, e a
 * cópia volta voando para o lugar dela.
 */
export default function GalleryDetail({ index, getSource, onAway, onStep, onClose, onClosed }: GalleryDetailProps) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(0);
  const [closing, setClosing] = useState(false);
  const [instant, setInstant] = useState(false);
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const shownRef = useRef(0);
  const swipeX = useRef<number | null>(null);
  const sayTimer = useRef(0);
  const lastStep = useRef(0);

  const open = index !== null;
  // Fechado, o conteúdo fica o da última foto, para a volta não piscar vazia.
  if (index !== null && index !== shown) setShown(index);
  const photo = PHOTOS[index ?? shown];

  useEffect(() => setHost(document.body), []);

  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);

  useEffect(() => {
    if (!open && !closing) return;
    holdScroll(true);
    return () => holdScroll(false);
  }, [open, closing]);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  /*
   * Os tweens da foto e da legenda vivem fora do React. Se a página sai no
   * meio de um voo, eles seguiriam rodando e o onComplete chamaria setState
   * e onClosed num componente que já foi embora. As cópias entram com o
   * portal (depende do host), então os elementos são guardados aqui. Cada
   * tween morre inteiro (kill sem alvo): killTweensOf com vários alvos só
   * tira as propriedades de um tween que ainda não começou, e o onComplete
   * dele continuaria marcado.
   */
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const targets = [printRef.current, textRef.current].filter((el) => el !== null);
    return () => {
      alive.current = false;
      if (targets.length > 0) gsap.getTweensOf(targets).forEach((tween) => tween.kill());
    };
  }, [host]);

  useModalFocus({
    open,
    root: rootRef,
    panel: panelRef,
    initial: backRef,
    onClose,
    returnFocus: () => getSource(shownRef.current)?.button ?? null,
  });

  // A ida e a volta da cópia. É layout effect para medir antes de pintar.
  useLayoutEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    const print = printRef.current;
    const fly = !prefersLessMotion();
    setInstant(!fly);
    if (!print) return;

    if (open) {
      const source = index === null ? null : getSource(index);
      if (!fly) return;
      if (!source) {
        gsap.fromTo(print, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out", overwrite: true });
        return;
      }
      const from = rectOf(source);
      gsap.set(print, { clearProps: "all" });
      const to = print.getBoundingClientRect();
      onAway(source.button);
      gsap.fromTo(
        print,
        {
          x: from.cx - (to.left + to.width / 2),
          y: from.cy - (to.top + to.height / 2),
          scale: from.w / to.width,
          rotation: from.r,
        },
        { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.75, ease: "power3.inOut", overwrite: true },
      );
      return;
    }

    const finish = () => {
      if (!alive.current) return;
      setClosing(false);
      onAway(null);
      gsap.set([print, textRef.current], { clearProps: "all" });
      onClosed();
    };

    if (!fly) {
      finish();
      return;
    }

    setClosing(true);
    const target = getSource(shownRef.current);
    const to = target ? rectOf(target) : null;
    if (!target || !to || !onScreen(to)) {
      gsap.to(print, { opacity: 0, y: 12, duration: 0.24, ease: "power1.in", overwrite: true, onComplete: finish });
      return;
    }

    onAway(target.button);
    const x0 = Number(gsap.getProperty(print, "x")) || 0;
    const y0 = Number(gsap.getProperty(print, "y")) || 0;
    const s0 = Number(gsap.getProperty(print, "scale")) || 1;
    const now = print.getBoundingClientRect();
    const baseWidth = print.offsetWidth || now.width / s0;
    gsap.to(print, {
      x: to.cx - (now.left + now.width / 2 - x0),
      y: to.cy - (now.top + now.height / 2 - y0),
      scale: to.w / baseWidth,
      rotation: to.r,
      opacity: 1,
      duration: 0.6,
      ease: "power3.inOut",
      overwrite: true,
      onComplete: finish,
    });
  }, [open, index, getSource, onAway, onClosed]);

  const say = (text: string) => {
    window.clearTimeout(sayTimer.current);
    setStatus("");
    sayTimer.current = window.setTimeout(() => setStatus(text), SAY_DELAY_MS);
  };

  const step = (direction: number) => {
    if (index === null) return;
    const next = (index + direction + COUNT) % COUNT;
    onStep(next);
    onAway(null);
    say(PHOTOS[next].title);
    const now = performance.now();
    const quick = now - lastStep.current < QUICK_STEP_MS;
    lastStep.current = now;
    if (prefersLessMotion()) return;
    // Seta atrás de seta: nada volta do zero (piscaria); a foto nova só aparece.
    if (quick) {
      gsap.killTweensOf([textRef.current, printRef.current]);
      gsap.set([textRef.current, printRef.current], { clearProps: "opacity,visibility,x,y,scale,rotation" });
      return;
    }
    gsap.fromTo(textRef.current, { autoAlpha: 0, x: 14 * direction }, { autoAlpha: 1, x: 0, duration: 0.5, ease: "power2.out", overwrite: true });
    gsap.fromTo(
      printRef.current,
      { opacity: 0, x: 24 * direction, y: 0, scale: 1, rotation: 0.6 * direction },
      { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0, duration: 0.5, ease: "power2.out", overwrite: true },
    );
  };

  // As setas trocam de foto (o Esc é do useModalFocus).
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      stepRef.current(event.key === "ArrowRight" ? 1 : -1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const onPointerDown = (event: PointerEvent) => {
    swipeX.current = event.clientX;
  };

  const onPointerUp = (event: PointerEvent) => {
    if (swipeX.current === null) return;
    const dx = event.clientX - swipeX.current;
    swipeX.current = null;
    if (Math.abs(dx) > SWIPE_PX) step(dx < 0 ? 1 : -1);
  };

  if (!host) return null;

  const note = PLACE_NOTES[photo.placeId];
  const at = index ?? shown;

  return createPortal(
    <div
      ref={rootRef}
      className={styles.root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-detail-title"
      aria-hidden={open ? undefined : true}
      data-open={open ? "" : undefined}
      data-closing={closing ? "" : undefined}
      data-instant={instant ? "" : undefined}
    >
      <div className={styles.backdrop} onClick={onClose} />
      <div className={styles.layout}>
        <div
          className={styles.frame}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipeX.current = null;
          }}
        >
          <div ref={printRef} className={styles.print}>
            <GalleryPaper
              key={photo.file}
              className={styles.paper}
              file={photo.file}
              alt={photo.title}
              sizes="(min-width: 900px) 62vw, 100vw"
              eager
            />
          </div>
        </div>

        <div ref={panelRef} className={styles.panel}>
          <div className={styles.bar}>
            <span className={styles.count}>
              {twoDigits(at + 1)} / {twoDigits(COUNT)}
            </span>
            <button ref={backRef} type="button" className={styles.back} onClick={onClose}>
              <IconClose />
              <span>{TEXT.back}</span>
            </button>
          </div>

          <div ref={textRef} className={styles.text}>
            <span className={styles.kicker}>{photo.kicker}</span>
            <h3 id="gallery-detail-title" className={styles.title}>
              {photo.title}
            </h3>
            <p className={styles.caption}>{photo.caption}</p>
            {note && <p className={styles.note}>{note}</p>}
          </div>

          <div className={styles.nav}>
            <button type="button" className={styles.navButton} onClick={() => step(-1)}>
              <IconChevronLeft />
              <span>{TEXT.prev}</span>
            </button>
            <button type="button" className={styles.navButton} onClick={() => step(1)}>
              <span>{TEXT.next}</span>
              <IconChevronRight />
            </button>
          </div>
        </div>
      </div>
      <p className={styles.hidden} role="status">
        {status}
      </p>
    </div>,
    host,
  );
}
