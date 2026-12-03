"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AccommodationTypesResult } from "@/app/_shared/lib/api/hooks/useAccommodationTypes";
import { formatPrice } from "@/app/_shared/lib/data/places";
import { gsap, ScrollTrigger, useGSAP } from "@/app/_shared/lib/gsap";
import { headerBottom as measureHeader } from "@/app/_shared/lib/header-bottom";
import { savedPace, scrollPace } from "@/app/_shared/lib/motion";
import { scrollToY } from "@/app/_shared/lib/section-nav";
import { clamp } from "@/app/_shared/lib/scroll-frame";
import { useSettings } from "@/app/_shared/panels/settings-panel/SettingsProvider/SettingsProvider";
import SectionLink from "@/app/_shared/site-header/header-utils/SectionLink/SectionLink";
import { shardFor } from "../../main-utils/catalog-shards";
import CatalogStatus from "../../main-utils/CatalogStatus/CatalogStatus";
import { fitText, type FitLevel } from "../../main-utils/fit-text";
import PhotoFragment from "../../main-utils/PhotoFragment/PhotoFragment";
import VanishText from "../../main-utils/VanishText/VanishText";
import styles from "./SuitesSection.module.scss";

const COMPACT_WIDTH = 900;
const DESIGN_WIDTH = 1440;
const MAX_UNIT = 1.78;
const PHOTO_RATIO = 0.72;
const ASIDE_ROOM = 40;
const CAPSULE_ROOM = 96;
const STEP = 1.6;
const MIN_SCENE = 70;
const GOOD_SCENE = 160;
/* O raio do prisma é sceneW / (2 · tan(π / faces)): com 2 faces, tan(π/2) não existe. */
const MIN_FACES = 3;

type SuitesSectionProps = {
  catalog: AccommodationTypesResult;
  /* Recebe o código do tipo de acomodação escolhido. */
  onChoose: (code: string) => void;
};

/*
 * O pin desta seção nasce depois do pin do rodapé (espera o catálogo), e o
 * ScrollTrigger recalcula na ordem em que os pins foram criados. Sem o
 * sort(), o rodapé seria medido antes do espaço deste pin existir e
 * começaria cedo demais, por cima da Galeria.
 */
function refreshInPageOrder() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

function px(value: number) {
  return `${value.toFixed(1)}px`;
}

function layout(
  root: HTMLElement,
  heading: HTMLElement,
  articles: HTMLElement[],
  tight = false,
  pass = 0,
): { compact: boolean; radius: number } {
  if (tight) root.dataset.tight = "";
  else delete root.dataset.tight;

  const width = root.clientWidth;
  const height = root.clientHeight;
  const compact = width < COMPACT_WIDTH;
  const unit = compact ? 1 : clamp(width / DESIGN_WIDTH, 1, MAX_UNIT);
  const gutter = parseFloat(getComputedStyle(root).paddingLeft) || 20;
  const headerBottom = measureHeader();
  const set = (name: string, value: number) => root.style.setProperty(name, px(value));

  set("--head-top", headerBottom + (compact ? 16 : 24 * unit));
  const headBottom = tight
    ? headerBottom
    : heading.getBoundingClientRect().bottom - root.getBoundingClientRect().top;

  let sceneLeft: number;
  let sceneTop: number;
  let sceneW: number;
  let sceneH: number;
  let textTop: number;
  let textBottom: number;

  if (compact) {
    sceneLeft = gutter;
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

    const settled = heading.getBoundingClientRect().bottom - root.getBoundingClientRect().top;
    if (!tight && pass < 2 && Math.abs(settled - headBottom) > 1) {
      return layout(root, heading, articles, tight, pass + 1);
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

  /* No celular, o resumo vale mais que o tamanho da foto: tenta com resumo primeiro. */
  const missing = fitAll(compact ? "tight" : undefined);
  if (compact && !tight && missing > 0 && sceneH - missing < GOOD_SCENE) {
    return layout(root, heading, articles, true);
  }
  if (missing > 0 && compact) {
    const cut = Math.min(missing + 8, sceneH - MIN_SCENE);
    sceneH -= cut;
    sceneW = sceneH / PHOTO_RATIO;
    sceneLeft = (width - sceneW) / 2;
    textTop -= cut;
    let left = fitAll("tight");
    if (left > 0) left = fitAll();
    if (left > 0 && !tight) return layout(root, heading, articles, true);
  }

  set("--scene-left", sceneLeft);
  set("--scene-top", sceneTop);
  set("--scene-w", sceneW);
  set("--scene-h", sceneH);
  set("--dash-top", sceneTop + sceneH + (compact ? 12 : 20 * unit));
  set("--text-top", textTop);
  root.style.setProperty("--depth", px(1800 * unit));

  return { compact, radius: sceneW / (2 * Math.tan(Math.PI / articles.length)) };
}

export default function SuitesSection({ catalog, onChoose }: SuitesSectionProps) {
  const types = catalog.data ?? [];
  const prism = types.length >= MIN_FACES;
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const prismRef = useRef<HTMLDivElement>(null);
  const faces = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const goToRef = useRef<(index: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const { settings, ready } = useSettings();
  const pace = scrollPace(settings.speed);
  const paceRef = useRef<number>(pace);

  useEffect(() => {
    if (!ready || paceRef.current === pace) return;
    paceRef.current = pace;
    ScrollTrigger.refresh();
  }, [ready, pace]);

  useGSAP(
    () => {
      const root = rootRef.current;
      const heading = headingRef.current;
      if (!root || !heading) return;

      /*
       * A altura da seção mudou (o catálogo chegou, falhou ou o prisma saiu):
       * as seções de baixo precisam medir de novo onde começam.
       */
      const prism = prismRef.current;
      if (!prism) {
        delete root.dataset.tight;
        refreshInPageOrder();
        return;
      }
      paceRef.current = savedPace(paceRef.current);

      const articles = gsap.utils.toArray<HTMLElement>("[data-suite]", root);
      faces.current.length = articles.length;
      bars.current.length = articles.length;
      setActive(0);
      const turn = { p: 0 };
      const angle = 360 / articles.length;
      let geometry = layout(root, heading, articles);
      let shown = 0;

      const render = () => {
        const { radius } = geometry;
        prism.style.transform = `translateZ(${-radius}px) rotateY(${-turn.p * angle}deg)`;
        faces.current.forEach((face, index) => {
          if (!face) return;
          face.style.transform = `rotateY(${index * angle}deg) translateZ(${radius}px)`;
        });
        bars.current.forEach((bar, index) => {
          if (bar) bar.style.transform = `scaleX(${clamp(turn.p - index + 1).toFixed(3)})`;
        });
        const current = Math.round(turn.p);
        if (current !== shown) {
          shown = current;
          setActive(current);
        }
      };

      const remeasure = () => {
        geometry = layout(root, heading, articles);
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

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${window.innerHeight * (window.innerWidth < COMPACT_WIDTH ? 3.2 : 4) * paceRef.current}`,
        pin: true,
        pinSpacing: true,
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
    },
    /* Remonta tudo quando o catálogo muda (chegou, falhou, "Tentar novamente"). */
    { scope: rootRef, dependencies: [catalog.data, catalog.error], revertOnUpdate: true },
  );

  return (
    <section
      ref={rootRef}
      id="suites"
      className={styles.root}
      data-cards={prism ? undefined : ""}
      aria-labelledby="suites-title"
    >
      <div ref={headingRef} className={styles.heading}>
        <span className={styles.kicker}>Suítes</span>
        <h2 id="suites-title" className={styles.headline}>
          Onde dormir, <em>de frente para o mar.</em>
        </h2>
      </div>

      {types.length === 0 && <CatalogStatus catalog={catalog} className={styles.wide} />}

      {prism && (
        <>
          <div className={styles.scene} aria-hidden="true">
            <div ref={prismRef} className={styles.prism}>
              {types.map((type, index) => (
                <span
                  key={type.code}
                  ref={(element) => {
                    faces.current[index] = element;
                  }}
                  className={styles.face}
                >
                  <PhotoFragment
                    className={styles.photo}
                    src={type.photoUrl}
                    shard={shardFor(index)}
                    alt=""
                    sizes="(min-width: 900px) 46vw, 92vw"
                  />
                </span>
              ))}
            </div>
          </div>

          <ol className={styles.dashes}>
            {types.map((type, index) => (
              <li key={type.code}>
                <button
                  type="button"
                  className={styles.dash}
                  aria-label={type.name}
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
        </>
      )}

      {types.map((type, index) => (
        <article key={type.code} className={styles.suite} data-suite aria-label={type.name}>
          <div className={styles.content}>
            {!prism && (
              <PhotoFragment
                className={styles.cardPhoto}
                src={type.photoUrl}
                shard={shardFor(index)}
                alt=""
                sizes="(min-width: 900px) 46vw, 92vw"
              />
            )}
            <VanishText as="h3" className={styles.title} parts={[type.name]} />
            <p className={styles.price} data-reveal>
              <b>{formatPrice(type.nightlyRate)}</b>
              <span>por noite</span>
            </p>
            <p className={styles.description} data-reveal>
              {type.description}
            </p>
            <div className={styles.facts} data-reveal>
              <p className={styles.capacity}>Até {type.capacity} hóspedes</p>
              {type.amenities.length > 0 && (
                <ul className={styles.amenities} aria-label={`Amenidades de ${type.name}`}>
                  {type.amenities.map((amenity) => (
                    <li key={amenity.code}>{amenity.name}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className={styles.actions} data-reveal>
              <SectionLink
                href="#reserva"
                className={styles.book}
                onNavigate={() => onChoose(type.code)}
              >
                Reservar
              </SectionLink>
              {prism && (
                <Link href="/acomodacoes" className={styles.all}>
                  Ver todas as acomodações
                </Link>
              )}
            </div>
          </div>
        </article>
      ))}

      {!prism && (
        <p className={styles.wide}>
          <Link href="/acomodacoes" className={styles.all}>
            Ver todas as acomodações
          </Link>
        </p>
      )}
    </section>
  );
}
