"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { useMediaQuery } from "@/app/_shared/lib/device/useMediaQuery";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { guestFacts, withDetails } from "@/app/_shared/lib/data/suite-details";
import { gsap, ScrollTrigger, useGSAP } from "@/app/_shared/lib/gsap";
import { headerBottom as measureHeader } from "@/app/_shared/lib/header-bottom";
import { prefersLessMotion, savedPace, scrollPace } from "@/app/_shared/lib/motion";
import { CTA } from "@/app/_shared/lib/pages";
import { clamp } from "@/app/_shared/lib/scroll-frame";
import { scrollToY } from "@/app/_shared/lib/section-nav";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/SettingsProvider";
import { shardFor } from "../../main-utils/catalog-shards";
import CatalogStatus from "../../main-utils/CatalogStatus/CatalogStatus";
import DetailsButton from "../../main-utils/DetailsButton/DetailsButton";
import FactList from "../../main-utils/FactList/FactList";
import { fitText, type FitLevel } from "../../main-utils/fit-text";
import PhotoFragment from "../../main-utils/PhotoFragment/PhotoFragment";
import VanishText from "../../main-utils/VanishText/VanishText";
import styles from "./SuitesSection.module.scss";

type SuitesSectionProps = {
  catalog: AccommodationTypesResult;
  /* Abre o visualizador da suíte (o estado mora no LandingMain). */
  onOpen: (code: string) => void;
};

type Geometry = { compact: boolean; radius: number };

const LESS_MOTION = "(prefers-reduced-motion: reduce)";
const COMPACT_WIDTH = 900;
const DESIGN_WIDTH = 1440;
const MAX_UNIT = 1.78;
const PHOTO_RATIO = 0.72;
const ASIDE_ROOM = 40;
const CAPSULE_ROOM = 96;
const STEP = 1.6;
const MIN_SCENE = 70;
const GOOD_SCENE = 160;
/* Quanto da foto pode ceder para os fatos (área, cama…) continuarem à vista. */
const FACTS_TRIM = 0.15;

/*
 * O prisma tem sempre 3 lados e gira 120° por suíte, com qualquer número de
 * tipos. Num prisma de 6 lados as vizinhas (a 60°) ficariam à vista por cima
 * do texto; aqui cada suíte tem a sua face e só as duas do giro em curso
 * aparecem. Com menos de 3 tipos não há giro: a seção vira a grade parada.
 */
const SIDES = 3;

/* A cena nasceu com 3 suítes em 4 telas (3,2 no celular): cada suíte mantém esse passo. */
const BASE_SUITES = 3;

/* As medidas que layout() escreve na seção; a limpeza apaga todas. */
const LAYOUT_VARS = [
  "--head-top",
  "--head-left",
  "--head-right",
  "--scene-left",
  "--scene-top",
  "--scene-w",
  "--scene-h",
  "--dash-top",
  "--text-top",
  "--text-right",
  "--text-bottom",
  "--text-left",
  "--depth",
  "--su-run",
] as const;

/*
 * A altura desta seção muda (o catálogo chegou, falhou, a cena montou ou
 * desmontou), e ela nasce depois de gatilhos que ficam abaixo dela. O
 * sort() põe os gatilhos na ordem da página antes de medir: a Ilha muda a
 * própria altura no onRefreshInit, e quem vem depois dela precisa medir depois.
 */
function refreshInPageOrder(): void {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

function px(value: number): string {
  return `${value.toFixed(1)}px`;
}

/* "Seis jeitos de dormir": a contagem vem do catálogo. Com 0 ou 1 tipo, a frase antiga. */
function headlineLead(count: number): string {
  return count > 1 ? `${capitalize(numberWords(count))} jeitos de dormir ` : "Onde dormir, ";
}

/*
 * Mede o palco e escreve as posições do título, da foto, dos traços e do
 * texto como variáveis CSS na seção. No celular e no tablet em pé a foto
 * cede até 15% para os fatos ficarem, e encolhe mais antes de o texto perder
 * o resumo; se nem assim couber, o título sai da vista (tight).
 */
function layout(
  root: HTMLElement,
  stage: HTMLElement,
  heading: HTMLElement,
  articles: HTMLElement[],
  tight = false,
  pass = 0,
): Geometry {
  if (tight) root.dataset.tight = "";
  else delete root.dataset.tight;

  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const compact = width < COMPACT_WIDTH;
  const unit = compact ? 1 : clamp(width / DESIGN_WIDTH, 1, MAX_UNIT);
  const gutter = parseFloat(getComputedStyle(stage).paddingLeft) || 20;
  const headerBottom = measureHeader();
  const set = (name: string, value: number) => root.style.setProperty(name, px(value));
  const headingBottom = () => heading.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;

  set("--head-top", headerBottom + (compact ? 16 : 24 * unit));
  const headBottom = tight ? headerBottom : headingBottom();

  let sceneLeft: number;
  let sceneTop: number;
  let sceneW: number;
  let sceneH: number;
  let textTop: number;
  let textBottom: number;

  if (compact) {
    sceneTop = headBottom + 16;
    sceneW = width - gutter * 2;
    sceneH = Math.min(sceneW * PHOTO_RATIO, height * 0.38);
    sceneW = sceneH / PHOTO_RATIO;
    sceneLeft = (width - sceneW) / 2;
    textTop = sceneTop + sceneH + 44;
    textBottom = CAPSULE_ROOM;
    set("--text-left", gutter);
    set("--text-right", gutter);
    set("--head-left", gutter);
    set("--head-right", gutter);
  } else {
    const virtualW = width / unit;
    const textWidth = clamp(virtualW * 0.34, 360, 600) * unit;
    const gap = clamp(virtualW * 0.045, 44, 96) * unit;
    const free = width - gutter * 2 - ASIDE_ROOM * unit - textWidth - gap;
    const room = height - headBottom - 24 * unit - 72 * unit;
    sceneH = Math.min(room, free * PHOTO_RATIO);
    sceneW = Math.min(free, sceneH / PHOTO_RATIO);
    const spare = (free - sceneW) / 2;
    sceneLeft = gutter + ASIDE_ROOM * unit + spare;
    sceneTop = headBottom + 24 * unit + (room - sceneH) / 2;
    textTop = headerBottom + 24 * unit;
    textBottom = 64 * unit;
    set("--text-left", width - gutter - spare - textWidth);
    set("--text-right", gutter + spare);
    set("--head-left", sceneLeft);
    set("--head-right", gutter + spare + textWidth + gap);

    // O título mudou de largura e pode ter quebrado em outra linha: mede de novo.
    if (!tight && pass < 2 && Math.abs(headingBottom() - headBottom) > 1) {
      return layout(root, stage, heading, articles, tight, pass + 1);
    }
  }

  set("--text-bottom", textBottom);

  const fitAll = (floor?: FitLevel) => {
    const room = height - textTop - textBottom;
    return articles.reduce((worst, article) => {
      const content = article.firstElementChild;
      if (!(content instanceof HTMLElement)) return worst;
      set("--text-top", textTop);
      fitText(article, content, room, floor);
      return Math.max(worst, content.offsetHeight - room);
    }, 0);
  };

  let floor: FitLevel | undefined = compact ? "short" : undefined;
  let missing = fitAll(floor);
  if (compact && missing > 0 && missing + 8 > sceneH * FACTS_TRIM) {
    floor = "tight";
    missing = fitAll(floor);
  }
  if (compact && !tight && missing > 0 && sceneH - missing < GOOD_SCENE) {
    return layout(root, stage, heading, articles, true);
  }
  if (missing > 0 && compact) {
    const cut = Math.min(missing + 8, sceneH - MIN_SCENE);
    sceneH -= cut;
    sceneW = sceneH / PHOTO_RATIO;
    sceneLeft = (width - sceneW) / 2;
    textTop -= cut;
    let left = fitAll(floor);
    if (left > 0) left = fitAll();
    if (left > 0 && !tight) return layout(root, stage, heading, articles, true);
  }

  set("--scene-left", sceneLeft);
  set("--scene-top", sceneTop);
  set("--scene-w", sceneW);
  set("--scene-h", sceneH);
  set("--dash-top", sceneTop + sceneH + (compact ? 12 : 20 * unit));
  set("--text-top", textTop);
  root.style.setProperty("--depth", px(1800 * unit));

  return { compact, radius: sceneW / (2 * Math.tan(Math.PI / SIDES)) };
}

/*
 * "Onde dormir": um prisma de fotos que gira enquanto a página rola, com o
 * texto de cada tipo trocando ao lado. O palco é sticky (não o pin do GSAP):
 * o pin troca a seção para fixed no meio da rolagem e dava um pulo de alguns
 * pixels ao prender e ao soltar. A seção ganha a altura do percurso
 * (--su-run) e o navegador segura o palco quadro a quadro.
 */
export default function SuitesSection({ catalog, onOpen }: SuitesSectionProps) {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const prismRef = useRef<HTMLDivElement>(null);
  const faces = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const goToRef = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const { settings, ready } = useSettings();
  const lessMotion = useMediaQuery(LESS_MOTION);
  const pace = scrollPace(settings.speed);
  const paceRef = useRef<number>(pace);

  const suites = (catalog.data ?? []).map(withDetails);
  const turning = suites.length >= SIDES;

  useEffect(() => {
    if (!ready || paceRef.current === pace) return;
    paceRef.current = pace;
    ScrollTrigger.refresh();
  }, [ready, pace]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const stage = stageRef.current;
      const heading = headingRef.current;
      const prism = prismRef.current;
      if (!root || !stage || !heading) return;

      // A tela é a fonte da verdade: na hidratação o lessMotion ainda vem do servidor (false).
      if (!prism || prefersLessMotion()) {
        delete root.dataset.tight;
        refreshInPageOrder();
        return;
      }

      paceRef.current = savedPace(paceRef.current);

      const articles = gsap.utils.toArray<HTMLElement>("[data-suite]", root);
      // Cópias de agora: num novo render o React zera os refs (null) antes desta limpeza rodar.
      const faceList = faces.current.slice(0, articles.length);
      const barList = bars.current.slice(0, articles.length);
      setActive(0);
      const turn = { p: 0 };
      const angle = 360 / SIDES;
      let geometry = layout(root, stage, heading, articles);
      let shown = 0;
      let live = true;

      const render = () => {
        if (!live) return;
        const { radius } = geometry;
        prism.style.transform = `translateZ(${-radius}px) rotateY(${-turn.p * angle}deg)`;
        faceList.forEach((face, index) => {
          if (!face) return;
          face.style.transform = `rotateY(${index * angle}deg) translateZ(${radius}px)`;
          face.style.visibility = Math.abs(index - turn.p) < 1 ? "visible" : "hidden";
        });
        barList.forEach((bar, index) => {
          if (bar) bar.style.transform = `scaleX(${clamp(turn.p - index + 1).toFixed(3)})`;
        });
        const current = Math.round(turn.p);
        if (current !== shown) {
          shown = current;
          setActive(current);
        }
      };

      const remeasure = () => {
        if (!live) return;
        geometry = layout(root, stage, heading, articles);
        render();
      };

      gsap.set(articles[0], { autoAlpha: 1 });

      const timeline = gsap.timeline({ defaults: { ease: "none" }, paused: true, onUpdate: render });

      articles.forEach((article, index) => {
        const at = index * STEP;
        const title = article.querySelector("[data-vanish]");
        const rest = gsap.utils.toArray<HTMLElement>("[data-reveal]", article);

        if (index > 0) {
          timeline.set(article, { autoAlpha: 1 }, at);
          if (title) timeline.fromTo(title, { "--in": 0 }, { "--in": 1, duration: 0.5, ease: "power2.out" }, at + 0.02);
          timeline.fromTo(
            rest,
            { autoAlpha: 0, y: 20 },
            { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.05, ease: "power2.out" },
            at + 0.1,
          );
        }

        if (index < articles.length - 1) {
          if (title) {
            timeline.fromTo(
              title,
              { "--out": 0 },
              { "--out": 1, duration: 0.45, ease: "power2.in", immediateRender: false },
              at + 1.1,
            );
          }
          timeline.fromTo(
            rest,
            { autoAlpha: 1, y: 0 },
            { autoAlpha: 0, y: -14, duration: 0.25, stagger: 0.03, immediateRender: false },
            at + 1.12,
          );
          timeline.set(article, { autoAlpha: 0 }, at + 1.5);
          timeline.to(turn, { p: index + 1, duration: 1, ease: "power2.inOut" }, at + 1);
        }
      });

      timeline.to({}, { duration: 0.4 });

      const tail = timeline.duration() - (articles.length - 1) * STEP;
      const stretch = timeline.duration() / ((BASE_SUITES - 1) * STEP + tail);
      const run = () =>
        Math.round(window.innerHeight * (window.innerWidth < COMPACT_WIDTH ? 3.2 : 4) * stretch * paceRef.current);

      // O percurso vira altura da seção antes de cada medição: o fim do gatilho é o quadro em que o palco solta.
      const setRun = () => root.style.setProperty("--su-run", `${run()}px`);
      setRun();
      ScrollTrigger.addEventListener("refreshInit", setRun);

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${run()}`,
        scrub: window.innerWidth < COMPACT_WIDTH ? 0.35 : 0.6,
        animation: timeline,
        onRefresh: remeasure,
      });

      goToRef.current = (index: number) => {
        const time = index * STEP + 0.5;
        scrollToY(trigger.start + (time / timeline.duration()) * (trigger.end - trigger.start));
      };

      remeasure();
      refreshInPageOrder();

      // O que não é tween do GSAP (o revert não desfaz): volta tudo para a grade parada.
      // O revert ainda roda a linha do tempo de volta ao início; live = false
      // impede esse último render de escrever as poses de novo.
      return () => {
        live = false;
        ScrollTrigger.removeEventListener("refreshInit", setRun);
        goToRef.current = () => {};
        LAYOUT_VARS.forEach((name) => root.style.removeProperty(name));
        delete root.dataset.tight;
        prism.style.removeProperty("transform");
        faceList.forEach((face) => face?.style.removeProperty("transform"));
        faceList.forEach((face) => face?.style.removeProperty("visibility"));
        barList.forEach((bar) => bar?.style.removeProperty("transform"));
        articles.forEach((article) => delete article.dataset.fit);
      };
    },
    /* Remonta quando o catálogo muda (chegou, falhou, "Tentar novamente") ou o movimento reduzido liga/desliga. */
    { scope: rootRef, dependencies: [catalog.data, catalog.error, lessMotion], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      id="suites"
      className={styles.root}
      data-seam-line=""
      data-static={turning ? undefined : ""}
      data-cue-off
      aria-labelledby="suites-title"
    >
      <div ref={stageRef} className={styles.stage}>
        <div ref={headingRef} className={styles.heading}>
          <span className={styles.kicker}>Suítes</span>
          <h2 id="suites-title" className={styles.headline}>
            {headlineLead(suites.length)}
            <em>de frente para o mar.</em>
          </h2>
        </div>

        {suites.length === 0 && <CatalogStatus catalog={catalog} className={styles.status} />}

        <div className={styles.scene} aria-hidden="true">
          <div ref={turning ? prismRef : undefined} className={styles.prism}>
            {suites.map((suite, index) => (
              <span
                key={suite.code}
                ref={(element) => {
                  faces.current[index] = element;
                }}
                className={styles.face}
                style={{ "--i": index } as CSSProperties}
              >
                <PhotoFragment
                  className={styles.photo}
                  src={suite.photoUrl}
                  shard={suite.details?.shard ?? shardFor(index)}
                  alt=""
                  sizes="(min-width: 900px) 46vw, 92vw"
                />
              </span>
            ))}
          </div>
        </div>

        {turning && (
          <ol className={styles.dashes} style={{ "--su-count": suites.length } as CSSProperties}>
            {suites.map((suite, index) => (
              <li key={suite.code}>
                <button
                  type="button"
                  className={styles.dash}
                  aria-label={suite.name}
                  aria-current={index === active ? "step" : undefined}
                  onClick={() => goToRef.current(index)}
                >
                  <span
                    ref={(element) => {
                      bars.current[index] = element;
                    }}
                  />
                </button>
              </li>
            ))}
          </ol>
        )}

        {suites.map((suite, index) => (
          <article
            key={suite.code}
            className={styles.suite}
            data-suite
            aria-label={suite.name}
            style={{ "--i": index } as CSSProperties}
          >
            <div className={styles.content}>
              {suite.details && (
                <span className={styles.suiteKicker} data-reveal>
                  {suite.details.kicker}
                </span>
              )}
              <VanishText as="h3" className={styles.title} parts={[suite.name]} />
              <p className={styles.summary} data-reveal>
                {suite.details?.summary ?? suite.description}
              </p>
              {suite.details && (
                <p className={styles.description} data-reveal>
                  {suite.description}
                </p>
              )}
              <div className={styles.facts} data-reveal>
                {suite.details ? (
                  <FactList facts={guestFacts(suite.details, suite.capacity)} />
                ) : (
                  <>
                    <p className={styles.capacity}>Até {suite.capacity} hóspedes</p>
                    {suite.amenities.length > 0 && (
                      <ul className={styles.amenities} aria-label={`Amenidades de ${suite.name}`}>
                        {suite.amenities.map((amenity) => (
                          <li key={amenity.code}>{amenity.name}</li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
              <div className={styles.actions} data-reveal>
                <Link href={CTA.href} className={styles.book}>
                  {CTA.label}
                  <span className={styles.hidden}>: {suite.name}</span>
                </Link>
                <DetailsButton
                  name={suite.name}
                  onOpen={() => onOpen(suite.code)}
                  onHover={(on) => faces.current[index]?.toggleAttribute("data-hover", on)}
                />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
