"use client";

import { useEffect, useRef } from "react";
import { PLACES } from "@/app/_shared/lib/data/places";
import { gsap, ScrollTrigger, useGSAP } from "@/app/_shared/lib/gsap";
import { sceneRun, scrollPace } from "@/app/_shared/lib/motion";
import { clamp, ease, onScrollFrame } from "@/app/_shared/lib/scroll-frame";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import VanishText from "@/app/_shared/text/VanishText/VanishText";
import { CLOSING_MESSAGE } from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/credits";
import FooterContent from "@/app/(landing)/landing-layout/LandingFooter/footer-utils/FooterContent/FooterContent";
import {
  COMPACT_WIDTH,
  applyPose,
  blend,
  closingPaths,
  closingPose,
  createClosingState,
  measureClosing,
  slotPose,
  type ClosingShape,
} from "./closing-layout";
import styles from "./FooterFragments.module.scss";

/* A forma dos fragmentos antes de pousarem: a hélice (DNA) ou a concha. */
type FooterFragmentsProps = { shape: ClosingShape };

/*
 * Na régua (sceneRun): os fragmentos chegam, a forma gira, a mensagem fica.
 * Mais curto que um passo por parte: o fim não se arrasta.
 */
const FOOTER_STEPS = 1.8;

/* Quando cada fragmento pousa: um atrás do outro, na ordem da faixa. */
function landingDelay(order: number): number {
  return order * 0.015;
}

/*
 * O fechamento animado do rodapé: os 14 fragmentos montam a forma escolhida
 * nos Ajustes enquanto a cena fica parada, e depois pousam nas fotos do
 * conteúdo do rodapé, que vem logo abaixo.
 */
export default function FooterFragments({ shape }: FooterFragmentsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const fragRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const helixRef = useRef<SVGSVGElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const fragments = useRef<(HTMLSpanElement | null)[]>([]);
  const { settings, ready } = useSettings();
  const pace = scrollPace(settings.speed);
  const paceRef = useRef(pace);
  /* A forma é lida a cada quadro: trocar nos Ajustes redesenha sem montar a cena de novo. */
  const shapeRef = useRef(shape);
  const redrawRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    if (shapeRef.current === shape) return;
    shapeRef.current = shape;
    redrawRef.current();
  }, [shape]);

  /*
   * Os Ajustes (o provedor, pai deste) gravam a velocidade no <html> depois
   * deste efeito: mede no quadro seguinte.
   */
  useEffect(() => {
    if (!ready || paceRef.current === pace) return;
    paceRef.current = pace;
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [ready, pace]);

  useGSAP(
    () => {
      const wrap = fragRef.current;
      const scene = sceneRef.current;
      const center = centerRef.current;
      const message = messageRef.current;
      const content = contentRef.current;
      const helix = helixRef.current;
      if (!wrap || !scene || !center || !message || !content || !helix) return;
      const [strandA, strandB, rungs] = Array.from(helix.querySelectorAll("path"));

      const slots = PLACES.map((_, order) =>
        content.querySelector<HTMLElement>(`[data-slot="${order}"]`),
      );
      const state = createClosingState();
      let frame = measureClosing(message.offsetHeight);
      /* "before" / "after": já desenhado parado fora da cena. */
      let idle = "";
      /*
       * Longe do rodapé (mais de uma tela), o quadro nem mede nada. Medir aqui
       * a cada quadro, depois de outra cena escrever estilos (a Ilha), forçava
       * o navegador a refazer o layout no meio do quadro, e a rolagem caía de
       * fps em qualquer ponto da página.
       */
      let near = true;

      /*
       * Desenha um quadro. Primeiro lê todas as medidas, depois escreve todos
       * os estilos: ler e escrever alternado, fragmento por fragmento, fazia o
       * navegador recalcular o layout a cada leitura (layout thrashing).
       */
      const render = () => {
        if (!near && idle) return;
        /* A cena fica parada (sticky) no percurso; antes e depois ela rola junto com a página. */
        const shift = scene.getBoundingClientRect().top;
        const contentTop = content.getBoundingClientRect().top;
        const travel = clamp((frame.height - contentTop) / (frame.height * 0.85));

        /* Fora da cena e já desenhado assim: nada muda, poupa o quadro. */
        const zone = shift >= frame.height && state.build <= 0 ? "before" : travel >= 1 ? "after" : "";
        if (zone && zone === idle) return;
        idle = zone;

        const slotBoxes = slots.map((slot) => slot?.getBoundingClientRect() ?? null);
        const fade = 1 - clamp(travel * 4);
        message.style.opacity = String(fade);

        const paths = closingPaths(shapeRef.current, frame, state);
        strandA?.setAttribute("d", paths.strandA);
        strandB?.setAttribute("d", paths.strandB);
        rungs?.setAttribute("d", paths.rungs);
        helix.style.opacity = String(fade);
        helix.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;

        fragments.current.forEach((element, order) => {
          const slot = slots[order];
          const box = slotBoxes[order];
          if (!element || !slot || !box) return;
          const from = closingPose(shapeRef.current, order, frame, state);
          from.y += shift;
          const amount = ease(clamp(travel * 1.35 - landingDelay(order)));
          const landed = amount >= 0.999;

          if (landed !== slot.hasAttribute("data-landed")) {
            if (landed) slot.dataset.landed = "";
            else delete slot.dataset.landed;
          }

          const pose = amount > 0 ? blend(from, slotPose(box), amount) : from;
          if (amount > 0) pose.opacity = Math.max(pose.opacity, amount);
          applyPose(element, pose, !landed);
        });
      };

      /*
       * A timeline (onUpdate) e a rolagem (onScrollFrame) só marcam que o
       * quadro mudou; um único ouvinte no ticker do GSAP desenha uma vez por
       * quadro, depois que a timeline já atualizou o estado. Antes, as duas
       * fontes chamavam o render, e ele rodava duas vezes por quadro.
       */
      let dirty = true;
      const requestRender = () => {
        dirty = true;
      };
      const flush = () => {
        if (!dirty) return;
        dirty = false;
        render();
      };
      gsap.ticker.add(flush);
      redrawRef.current = () => {
        idle = "";
        requestRender();
      };

      const remeasure = () => {
        center.style.paddingTop = "0px";
        frame = measureClosing(message.offsetHeight);
        center.style.paddingTop = `${frame.messageTop.toFixed(1)}px`;
        idle = "";
        render();
      };

      const text = message.querySelector("[data-vanish]");
      const kicker = message.querySelector("[data-kicker]");

      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        paused: true,
        onUpdate: requestRender,
      });

      /*
       * A cena começa a se montar enquanto ainda sobe para a tela (a entrada,
       * LEAD), não só quando encosta no topo: a frase e a hélice já aparecem
       * quando as últimas fotos da seção de cima saem, sem uma tela vazia no
       * meio. LEAD vale uma altura de tela no ritmo padrão (o percurso parado
       * tem 2 telas para 3,2 unidades).
       */
      const LEAD = 1.6;
      /* Os fragmentos se juntam na forma, que gira enquanto a pessoa rola. */
      timeline
        .fromTo(state, { build: 0 }, { build: 1, duration: 1.8, ease: "power2.out" }, 0.5)
        .fromTo(
          state,
          { twist: 0 },
          { twist: Math.PI * 1.6, duration: LEAD + 2.8, ease: "power1.inOut" },
          0,
        );
      if (kicker) {
        timeline.fromTo(
          kicker,
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.4 },
          0.45,
        );
      }
      if (text) {
        timeline.fromTo(
          text,
          { "--in": 0 },
          { "--in": 1, duration: 0.6, ease: "power2.out" },
          0.55,
        );
      }
      timeline.to({}, { duration: 0.4 }, LEAD + 2.8);

      const length = () => sceneRun(FOOTER_STEPS);

      /* O bloco ganha a altura do percurso; a cena, sticky dentro dele, fica parada nesse trecho. */
      const setRun = () => wrap.style.setProperty("--ft-run", `${Math.round(length())}px`);
      setRun();
      ScrollTrigger.addEventListener("refreshInit", setRun);

      /*
       * Sticky, não o pin do GSAP: com a rolagem nativa, o pin (fixed trocado
       * na thread principal) dava um pulo de alguns px ao prender e ao soltar.
       * O trigger é o bloco (que nunca prende): começa quando ele aparece
       * embaixo (a entrada) e termina no fim do percurso parado.
       */
      ScrollTrigger.create({
        trigger: wrap,
        start: "top bottom",
        end: () => `+=${Math.round(window.innerHeight + length())}`,
        /* A última cena da página: medida depois de todas as outras. */
        refreshPriority: -100,
        scrub: window.innerWidth < COMPACT_WIDTH ? 0.35 : 0.6,
        animation: timeline,
        onRefresh: remeasure,
      });

      const watcher = new IntersectionObserver(
        ([entry]) => {
          near = entry.isIntersecting;
          requestRender();
        },
        { rootMargin: "100% 0px" },
      );
      watcher.observe(wrap);

      remeasure();
      const stop = onScrollFrame(requestRender);
      return () => {
        stop();
        watcher.disconnect();
        redrawRef.current = () => undefined;
        gsap.ticker.remove(flush);
        ScrollTrigger.removeEventListener("refreshInit", setRun);
        wrap.style.removeProperty("--ft-run");
        slots.forEach((slot) => {
          if (slot) delete slot.dataset.landed;
        });
      };
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.root}>
      <div ref={fragRef} className={styles.frag}>
        <div ref={sceneRef} className={styles.scene}>
          <div ref={centerRef} className={styles.center} aria-hidden="true">
            <div ref={messageRef} className={styles.message}>
              <span className={styles.messageKicker} data-kicker>
                {CLOSING_MESSAGE.kicker}
              </span>
              <VanishText className={styles.messageText} parts={CLOSING_MESSAGE.parts} />
            </div>
          </div>
        </div>
      </div>

      <div className={styles.layer} aria-hidden="true">
        <svg ref={helixRef} className={styles.helix}>
          <path className={styles.strand} />
          <path className={styles.strand} />
          <path className={styles.rung} />
        </svg>
        {PLACES.map((place, order) => (
          <span
            key={place.id}
            ref={(element) => {
              fragments.current[order] = element;
            }}
            className={styles.fragment}
          >
            <PhotoFragment
              className={styles.photo}
              photo={place.photo}
              shard={place.shard}
              alt=""
              sizes="14rem"
            />
          </span>
        ))}
      </div>

      <FooterContent awaiting contentRef={contentRef} />
    </div>
  );
}
