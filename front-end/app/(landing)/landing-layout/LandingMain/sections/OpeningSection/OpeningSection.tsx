"use client";

import { useEffect, useRef } from "react";
import { HOTEL, RING_PLACES } from "@/app/_shared/lib/data/places";
import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { gsap, ScrollTrigger, useGSAP } from "@/app/_shared/lib/gsap";
import { prefersLessMotion, sceneRun, scrollPace } from "@/app/_shared/lib/motion";
import { setAnchor } from "@/app/_shared/lib/section-nav";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/useSettings";
import { CTA } from "@/app/_shared/lib/pages";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import { fitText, type FitLevel } from "@/app/(landing)/landing-layout/LandingMain/main-utils/fit-text";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import VanishText from "@/app/_shared/text/VanishText/VanishText";
import CurtainLink from "@/app/_shared/overlays/CurtainLink/CurtainLink";
import JourneySection from "@/app/(landing)/landing-layout/LandingMain/sections/JourneySection/JourneySection";
import {
  CLOSING_MESSAGE,
  HERO_TEXT,
  MESSAGES,
  PLACES_LABEL,
  PLACE_START,
  PLACE_STEP,
  type OpeningMessage,
} from "./opening-timeline";
import {
  COMPACT_WIDTH,
  applyPose,
  clearCompactHero,
  createState,
  fragmentPose,
  measureStory,
  photoOnLeft,
} from "./story-layout";
import styles from "./OpeningSection.module.scss";

/* A linha do tempo da cena, que os ajudantes de texto abaixo recebem. */
type Timeline = gsap.core.Timeline;

/* Só o que uma frase mostra: a de fechamento não tem os tempos da linha do tempo. */
type MessageText = Pick<OpeningMessage, "kicker" | "parts">;

/* No celular, a foto do lugar encolhe para dar espaço ao texto, mas nunca abaixo desta altura (px). */
const MIN_BAND = 70;

/*
 * Escutado só para remontar a cena quando a preferência do sistema muda (é a
 * dependência do useGSAP). Quem decide se a cena roda é o prefersLessMotion().
 */
const LESS_MOTION = "(prefers-reduced-motion: reduce)";

/* As variáveis que o remeasure escreve no palco e que o revert do GSAP não conhece. */
const STAGE_VARS = ["--text-top", "--text-bottom", "--text-width", "--text-near", "--text-far"];

/* Quanto a Abertura rola por lugar, em passos da régua (sceneRun). */
const OPENING_WEIGHT = 1.5;

/* O anel gira 80° a cada lugar (PLACE_STEP), sem parar: a velocidade dele, em graus por segundo da linha do tempo. */
const RING_SPEED = 80 / PLACE_STEP;

/* O giro começa quando o texto de abertura sai. */
const SPIN_START = 0.45;

/* Uma medida em px com uma casa decimal, para as variáveis do palco. */
function px(value: number) {
  return `${value.toFixed(1)}px`;
}

/*
 * Mostrar e esconder um texto (VanishText) são dois tweens espelhados, em
 * --in e em --out. O de saída usa immediateRender: false, para o valor
 * inicial dele só valer quando o tween começa.
 */
function showText(timeline: Timeline, target: Element | null, at: number, duration = 0.55) {
  if (!target) return;
  timeline.fromTo(target, { "--in": 0 }, { "--in": 1, duration, ease: "power2.out" }, at);
}

function hideText(timeline: Timeline, target: Element | null, at: number, duration = 0.55) {
  if (!target) return;
  timeline.fromTo(
    target,
    { "--out": 0 },
    { "--out": 1, duration, ease: "power2.in", immediateRender: false },
    at,
  );
}

/*
 * O mesmo par para o resto (kicker, resumo, botões): sobem e aparecem um
 * depois do outro, e somem subindo mais rápido.
 */
function showRest(timeline: Timeline, targets: Element[], at: number) {
  timeline.fromTo(
    targets,
    { autoAlpha: 0, y: 24 },
    { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06, ease: "power2.out" },
    at,
  );
}

function hideRest(timeline: Timeline, targets: Element[], at: number) {
  timeline.fromTo(
    targets,
    { autoAlpha: 1, y: 0 },
    { autoAlpha: 0, y: -14, duration: 0.3, stagger: 0.03, immediateRender: false },
    at,
  );
}

/*
 * A altura da abertura mudou (entrou ou saiu do modo parado): os gatilhos de
 * baixo (Suítes, Ilha, rodapé) foram medidos com a altura velha. O sort
 * vem antes, para a ordem dos gatilhos seguir a da página.
 */
function remeasureTriggers() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

/*
 * Uma frase da abertura. Na cena, todas ficam empilhadas no meio da roda; no
 * modo parado, a de fechamento ("Agora, onde dormir.") vai para depois do
 * percurso, que é onde ela faz sentido lida de cima para baixo.
 */
function MessageBox({ message, className = "" }: { message: MessageText; className?: string }) {
  return (
    <div className={`${styles.message} ${className}`} data-message>
      <span className={styles.messageKicker} data-kicker>
        {message.kicker}
      </span>
      <VanishText className={styles.messageText} parts={message.parts} />
    </div>
  );
}

/*
 * A Abertura: a foto do hotel vira uma roda de fotos, as frases passam no
 * meio dela e cada lugar do percurso abre ao lado, tudo preso à rolagem. Com
 * menos movimento não há cena: o palco mostra o modo parado.
 */
export default function OpeningSection() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const fragments = useRef<(HTMLSpanElement | null)[]>([]);
  const { settings, ready } = useSettings();
  const pace = scrollPace(settings.speed);
  const paceRef = useRef(pace);
  const lessMotion = useMediaQuery(LESS_MOTION);
  const built = useRef(false);

  /*
   * Os Ajustes (o provedor, pai deste) gravam a velocidade no <html> depois
   * deste efeito: por isso a medida fica para o quadro seguinte.
   */
  useEffect(() => {
    if (!ready || paceRef.current === pace) return;
    paceRef.current = pace;
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [ready, pace]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const stage = stageRef.current;
      const heroText = heroRef.current;
      const messages = messagesRef.current;
      if (!root || !stage || !heroText || !messages) return;

      /* A tela é a fonte da verdade: na hidratação o lessMotion ainda vem do servidor (false). */
      if (prefersLessMotion()) {
        stage.dataset.ready = "";
        if (built.current) remeasureTriggers();
        built.current = true;
        return;
      }

      const count = RING_PLACES.length;
      const state = createState(count);
      const order: number[] = [];
      const places = gsap.utils.toArray<HTMLElement>("[data-place]", stage);
      let frame = measureStory({ stage, heroText, messages, count });

      const render = () => {
        fragments.current.forEach((element, index) => {
          if (element) applyPose(element, fragmentPose(index, frame, state, order.indexOf(index)));
        });
      };

      const remeasure = () => {
        frame = measureStory({ stage, heroText, messages, count });
        stage.style.setProperty("--text-bottom", px(frame.text.bottom));
        stage.style.setProperty("--text-width", px(frame.text.width));
        stage.style.setProperty("--text-near", px(frame.text.near));
        stage.style.setProperty("--text-far", px(frame.text.far));

        const fitAll = (floor?: FitLevel) => {
          stage.style.setProperty("--text-top", px(frame.text.top));
          const room = frame.height - frame.text.top - frame.text.bottom;
          return places.reduce((worst, place) => {
            // O texto pelo atributo, não pela posição: o primeiro filho do
            // lugar é a foto do movimento reduzido (display: none, 0 px), e
            // medir ela fazia todo texto "caber" e passar da tela.
            const content = place.querySelector<HTMLElement>("[data-place-text]");
            if (!content) return worst;
            fitText(place, content, room, floor);
            return Math.max(worst, content.offsetHeight - room);
          }, 0);
        };

        /*
         * Celular (foto em cima, texto embaixo): o resumo é mais importante que
         * o tamanho da foto. Primeiro tenta com o resumo; se não couber, a foto
         * diminui; só se ainda faltar espaço o resumo sai.
         */
        const missing = fitAll(frame.stacked ? "tight" : undefined);
        if (missing > 0 && frame.stacked) {
          const band = frame.place[0];
          const cut = Math.min(missing + 8, band.h - MIN_BAND);
          const shrunk = { ...band, y: band.y - cut / 2, h: band.h - cut, w: band.w };
          frame.place = frame.place.map(() => shrunk);
          frame.text.top -= cut;
          if (fitAll("tight") > 0) fitAll();
        }

        render();
      };

      remeasure();
      stage.dataset.ready = "";

      /*
       * O inert do texto inicial segue o tempo da cena, não o evento de
       * rolagem: num salto pela cortina, o scrub chega ao tempo certo depois
       * do scroll, e o texto ficaria inerte de volta ao topo.
       */
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        paused: true,
        onUpdate: () => {
          render();
          heroText.inert = timeline.time() > 0.6;
        },
      });
      const heroTitle = heroText.querySelector("[data-vanish]");
      const heroRest = gsap.utils.toArray<HTMLElement>("[data-hero-rest]", heroText);

      hideText(timeline, heroTitle, 0.25, 0.8);
      hideRest(timeline, heroRest, 0.3);
      timeline
        .to(state, { hero: 0, duration: 1.1, ease: "power3.inOut" }, 0.4)
        .to(state, { ring: 1, duration: 1.1, ease: "power2.out" }, 0.6)
        .to(state, { tilt: 1, duration: 1.1, ease: "power2.inOut" }, 3.0);

      const messageBoxes = gsap.utils.toArray<HTMLElement>("[data-message]", messages);

      MESSAGES.forEach((message, index) => {
        const box = messageBoxes[index];
        if (!box) return;
        const text = box.querySelector("[data-vanish]");
        const kicker = box.querySelector("[data-kicker]");
        timeline.set(box, { autoAlpha: 1 }, message.at);
        showText(timeline, text, message.at + 0.05);
        if (kicker) showRest(timeline, [kicker], message.at);
        hideText(timeline, text, message.leave);
        if (kicker) hideRest(timeline, [kicker], message.leave + 0.05);
        timeline.set(box, { autoAlpha: 0 }, message.leave + 0.6);
      });

      timeline.addLabel(PLACES_LABEL, PLACE_START + 0.9);
      timeline.to(state, { mini: 1, duration: 1, ease: "power2.inOut" }, PLACE_START);

      places.forEach((place) => {
        const index = Number(place.dataset.place);
        const at = PLACE_START + (index - 1) * PLACE_STEP;
        const title = place.querySelector("[data-vanish]");
        const rest = gsap.utils.toArray<HTMLElement>("[data-reveal]", place);

        timeline.to(
          state.open,
          {
            [index]: 1,
            duration: 1,
            ease: "power3.inOut",
            onStart: () => {
              if (!order.includes(index)) order.push(index);
            },
          },
          at,
        );
        timeline.to(state, { side: photoOnLeft(index) ? 1 : 0, duration: 0.9, ease: "power2.inOut" }, at);
        timeline.set(place, { autoAlpha: 1 }, at + 0.6);
        showText(timeline, title, at + 0.65);
        showRest(timeline, rest, at + 0.7);
        hideText(timeline, title, at + 2.05);
        hideRest(timeline, rest, at + 2.1);
        timeline.to(state.open, { [index]: 0, duration: 0.6, ease: "power2.in" }, at + 2.1);
        timeline.set(place, { autoAlpha: 0 }, at + 2.5);
      });

      const closingAt = PLACE_START + places.length * PLACE_STEP;
      const closing = messageBoxes[MESSAGES.length];
      timeline.to(state, { mini: 0, duration: 1, ease: "power2.inOut" }, closingAt);

      /* Um tween só, linear, do começo ao fim da cena: o anel não para entre um lugar e outro. */
      const spinEnd = closingAt + 2;
      timeline.to(state, { angle: RING_SPEED * (spinEnd - SPIN_START), duration: spinEnd - SPIN_START }, SPIN_START);

      if (closing) {
        const text = closing.querySelector("[data-vanish]");
        const kicker = closing.querySelector("[data-kicker]");
        timeline.set(closing, { autoAlpha: 1 }, closingAt + 0.5);
        showText(timeline, text, closingAt + 0.55);
        if (kicker) showRest(timeline, [kicker], closingAt + 0.5);
        hideText(timeline, text, closingAt + 1.6);
        if (kicker) hideRest(timeline, [kicker], closingAt + 1.65);
      }

      timeline.to(state, { gone: 1, duration: 0.5 }, closingAt + 1.7);
      timeline.to({}, { duration: 0.1 }, closingAt + 2.2);

      /*
       * Um passo e meio da régua a cada lugar (PLACE_STEP segundos da linha do
       * tempo): a Abertura é a cena de chegada e pede mais calma que as outras.
       */
      const length = () => sceneRun((timeline.duration() / PLACE_STEP) * OPENING_WEIGHT);

      /*
       * Sem pin: a seção tem a altura da cena (uma tela + o percurso da
       * rolagem, em --op-run) e o palco fica grudado no topo com sticky. O
       * pin do GSAP pulava alguns pixels ao prender e soltar, e o
       * pin-spacer mudava a página por fora do React. O refreshInit roda
       * antes de cada refresh, então a altura acompanha a velocidade e o
       * tamanho da tela.
       */
      const setRun = () => {
        root.style.setProperty("--op-run", `${Math.round(length())}px`);
      };
      setRun();
      ScrollTrigger.addEventListener("refreshInit", setRun);

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${Math.round(length())}`,
        scrub: window.innerWidth < COMPACT_WIDTH ? 0.35 : 0.6,
        animation: timeline,
        onRefresh: remeasure,
      });

      const toTime = (time: number) =>
        trigger.start + (time / timeline.duration()) * (trigger.end - trigger.start);

      const dropOpening = setAnchor("abertura", () => trigger.start);
      const dropJourney = setAnchor("percurso", () => toTime(timeline.labels[PLACES_LABEL] + 0.3));

      /* Montada de novo (o sistema voltou a permitir movimento): entra na ordem certa dos gatilhos. */
      if (built.current) remeasureTriggers();
      built.current = true;

      return () => {
        dropOpening();
        dropJourney();
        ScrollTrigger.removeEventListener("refreshInit", setRun);
        root.style.removeProperty("--op-run");

        /* O revert do GSAP desfaz só o que o GSAP escreveu; o resto é desfeito aqui. */
        fragments.current.forEach((element) => element?.removeAttribute("style"));
        places.forEach((place) => delete place.dataset.fit);
        STAGE_VARS.forEach((name) => stage.style.removeProperty(name));
        messages.style.removeProperty("--message-width");
        clearCompactHero(heroText);
        heroText.inert = false;
        delete stage.dataset.ready;
      };
    },
    { scope: rootRef, dependencies: [lessMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      id="abertura"
      className={styles.root}
      aria-label="Abertura e percurso"
    >
      <div ref={stageRef} className={styles.stage}>
        <div ref={heroRef} className={styles.hero}>
          <span className={styles.heroSlot} data-hero-slot aria-hidden="true" />
          <span className={styles.kicker} data-hero-rest>
            {HERO_TEXT.kicker}
          </span>
          <VanishText
            as="h1"
            className={styles.title}
            parts={[HOTEL.headline[0], { accent: HOTEL.headline[1] }]}
          />
          <p className={styles.lead} data-hero-rest>
            {HERO_TEXT.lead}
          </p>
          <div className={styles.actions} data-hero-rest>
            <CurtainLink href={CTA.href} className={styles.book}>
              {CTA.label}
            </CurtainLink>
            <SectionLink href="#percurso" className={styles.discover}>
              Descobrir
            </SectionLink>
          </div>
          <PhotoFragment
            className={styles.heroPhoto}
            photo={HOTEL.photo}
            shard={HOTEL.shard}
            alt=""
            sizes="(min-width: 900px) 46vw, 92vw"
          />
        </div>

        <div className={styles.ring} aria-hidden="true">
          {RING_PLACES.map((place, index) => (
            <span
              key={place.id}
              ref={(element) => {
                fragments.current[index] = element;
              }}
              className={styles.fragment}
              data-hero-photo={index === 0 ? "" : undefined}
            >
              <PhotoFragment
                className={styles.photo}
                photo={place.photo}
                shard={place.shard}
                alt=""
                sizes="(min-width: 900px) 48vw, 92vw"
              />
            </span>
          ))}
        </div>

        <div ref={messagesRef} className={styles.messages}>
          {MESSAGES.map((message) => (
            <MessageBox key={message.kicker} message={message} />
          ))}
          <MessageBox message={CLOSING_MESSAGE} className={styles.closingInScene} />
        </div>

        <JourneySection />

        <MessageBox message={CLOSING_MESSAGE} className={styles.closingAfter} />
      </div>
    </section>
  );
}
