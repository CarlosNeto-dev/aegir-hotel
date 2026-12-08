"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ISLAND, SPOT_TYPES, SPOTS, tripTime } from "@/app/_shared/lib/data/island";
import { photoSrc } from "@/app/_shared/lib/data/photo-paths";
import { prefersLessMotion, savedPace } from "@/app/_shared/lib/motion";
import {
  toScreen,
  zoomPath,
  type Camera,
  type Free,
} from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-camera";
import {
  IMG_PER_UNIT,
  openPath,
  WORLD,
} from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-map";
import { coastKicker, type TvChapter } from "@/app/(landing)/landing-tv/tv-chapters";
import { watchScrollEdges } from "@/app/(landing)/landing-tv/tv-scroll";
import { easeInOut, flightMs, freeArea, spotAt, stepCamera } from "./tv-island";
import styles from "./TvIsland.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

type TvIslandProps = {
  chapter: TvChapter;
  number: number;
  index: number;
  onChoose: (index: number) => void;
};

/* O cartão leva 600 ms para entrar; trocar de novo antes disso é uma troca parada (como no TvSection). */
const ENTER_MS = 600;

/* Os textos fixos da página da ilha, num lugar só. */
const TEXT = {
  map: "Mapa de relevo de Milos, com o hotel e os lugares indicados",
  rail: "Lugares no mapa",
  overview: "Visão geral",
  from: "A partir do hotel",
  fact: "Bom saber",
} as const;

/* O nome de cada tipo de lugar pelo id, para o kicker do cartão. */
const TYPE_LABEL = new Map<string, string>(SPOT_TYPES.map((type) => [type.id, type.label]));

/*
 * "A ilha" na TV: o único capítulo que não é foto e texto. O mapa de relevo
 * ocupa a tela inteira e a câmera voa de um lugar ao outro (◀ ▶), com o
 * caminho a partir do hotel desenhado quando ela chega. O cartão do lugar
 * fica à esquerda, por cima do mar; embaixo, a linha numerada dos lugares,
 * no lugar da faixa curva das outras seções.
 *
 * A câmera é desenhada a cada quadro sem passar pelo React: o mundo (as
 * duas imagens do mapa) muda só o transform, e os pontos e o caminho são
 * recalculados na tela. Com menos movimento, a câmera pula direto.
 */
export default function TvIsland({ chapter, number, index, onChoose }: TvIslandProps) {
  const item = chapter.items[index];
  const spot = spotAt(index);

  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<SVGSVGElement>(null);
  const haloRef = useRef<SVGPathElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const hotelRef = useRef<HTMLSpanElement>(null);
  const pinsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const stopsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const camRef = useRef<Camera | null>(null);
  const freeRef = useRef<Free | null>(null);
  const stepRef = useRef(index);
  const frameRef = useRef(0);

  /* ◀ ▶ apertado várias vezes seguidas: o cartão novo só aparece (não pisca). */
  const [shown, setShown] = useState({ id: item.id, at: 0, still: false });
  if (shown.id !== item.id) {
    const now = performance.now();
    setShown({ id: item.id, at: now, still: now - shown.at < ENTER_MS });
  }

  /* Um quadro: o mapa, os pontos e o caminho do passo atual na câmera `cam`. */
  const paint = (cam: Camera) => {
    const free = freeRef.current;
    const world = worldRef.current;
    if (!free || !world) return;
    camRef.current = cam;

    const k = cam.z / IMG_PER_UNIT;
    const ox = free.x + free.w / 2 - cam.x * cam.z;
    const oy = free.y + free.h / 2 - cam.y * cam.z;
    world.style.transform = `translate3d(${ox.toFixed(2)}px, ${oy.toFixed(2)}px, 0) scale(${k.toFixed(5)})`;

    const place = (node: HTMLElement | null, point: readonly [number, number]) => {
      if (!node) return;
      const [x, y] = toScreen(cam, free, point);
      node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    WORLD.spots.forEach((point, i) => place(pinsRef.current[i], point));
    place(hotelRef.current, WORLD.hotel);

    const step = stepRef.current;
    const d = step > 0 ? openPath(WORLD.routes[step - 1].map((point) => toScreen(cam, free, point))) : "";
    haloRef.current?.setAttribute("d", d);
    routeRef.current?.setAttribute("d", d);
  };

  /* Mostra ou esconde o caminho desenhado (o CSS anima pelo data-on). */
  const showRoute = (on: boolean) => overRef.current?.toggleAttribute("data-on", on);

  /*
   * A área livre (à direita do cartão) a partir do tamanho do quadro, antes
   * da primeira pintura; muda junto com a tela, com a câmera já no lugar.
   */
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      freeRef.current = freeArea(width, height);
      cancelAnimationFrame(frameRef.current);
      paint(stepCamera(stepRef.current, freeRef.current));
      showRoute(true);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frameRef.current);
    };
    // paint e showRoute só leem refs: medir uma vez por montagem basta.
  }, []);

  /*
   * Cada troca de lugar: o caminho some, a câmera voa da posição de agora
   * (mesmo no meio de outro voo) e o caminho novo aparece quando ela chega.
   */
  useEffect(() => {
    if (stepRef.current === index) return;
    stepRef.current = index;
    const free = freeRef.current;
    const from = camRef.current;
    if (!free) return;

    const to = stepCamera(index, free);
    cancelAnimationFrame(frameRef.current);
    showRoute(false);

    if (!from || prefersLessMotion()) {
      paint(to);
      showRoute(true);
      return;
    }

    const path = zoomPath(from, to, Math.min(free.w, free.h));
    const ms = flightMs(path.S, savedPace(1));
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      paint(path.at(easeInOut(t)));
      if (t < 1) frameRef.current = requestAnimationFrame(tick);
      else showRoute(true);
    };
    frameRef.current = requestAnimationFrame(tick);
    // paint e showRoute só leem refs: só o lugar escolhido dispara o voo.
  }, [index]);

  /* O foco acompanha o lugar escolhido na linha de baixo (como no TvArc). */
  useEffect(() => {
    stopsRef.current[index]?.focus({ preventScroll: true });
  }, [index]);

  return (
    <section className={styles.root} aria-label={chapter.label}>
      <p className={styles.liveTitle} aria-live="polite">
        {item.label}
      </p>

      <div ref={stageRef} className={styles.stage} role="img" aria-label={TEXT.map}>
        <div
          ref={worldRef}
          className={styles.world}
          style={{ width: ISLAND.map.width, height: ISLAND.map.height }}
        >
          <img className={styles.map} src={photoSrc(ISLAND.map.light)} alt="" draggable={false} />
          <img className={`${styles.map} ${styles.dark}`} src={photoSrc(ISLAND.map.dark)} alt="" draggable={false} />
        </div>

        <svg ref={overRef} className={styles.over} aria-hidden="true">
          <path ref={haloRef} className={styles.halo} />
          <path ref={routeRef} className={styles.route} data-mode={spot?.mode} />
        </svg>

        <span ref={hotelRef} className={styles.hotel} aria-hidden="true">
          <span className={styles.hotelMark} />
          <span className={styles.hotelName}>{ISLAND.hotel.name}</span>
        </span>

        {SPOTS.map((place, i) => (
          <span
            key={place.id}
            ref={(node) => {
              pinsRef.current[i] = node;
            }}
            className={styles.pin}
            data-on={i + 1 === index ? "" : undefined}
            aria-hidden="true"
          >
            <span className={styles.pinNumber}>{i + 1}</span>
            {i + 1 === index && <span className={styles.pinName}>{place.name}</span>}
          </span>
        ))}
      </div>

      <p className={styles.counter} aria-hidden="true">
        {twoDigits(number)} · {chapter.label} · {index + 1} de {chapter.items.length}
      </p>

      <article className={`${styles.card} ${shown.still ? styles.still : ""}`} key={item.id}>
        {/* O texto inteiro, sempre: o que não cabe no cartão rola com ▼ ▲. */}
        <div className={styles.body} data-tv-scroll="" ref={watchScrollEdges}>
          {spot ? (
            <>
              <div
                className={styles.photo}
                role="img"
                aria-label={spot.photoAlt}
                style={{ backgroundImage: `url("${photoSrc(spot.photo)}")` }}
              />
              <p className={styles.kicker}>
                {twoDigits(index)} · {TYPE_LABEL.get(spot.type)} · {coastKicker(spot.coast)}
              </p>
              <h2 className={styles.title}>{spot.name}</h2>
              <p className={styles.trip}>
                {ISLAND.modes[spot.mode]} · {tripTime(spot.minutes)}
              </p>
              <p className={styles.text}>{spot.summary}</p>
              <dl className={styles.facts}>
                <div>
                  <dt>{TEXT.from}</dt>
                  <dd>{spot.from}</dd>
                </div>
                <div>
                  <dt>{TEXT.fact}</dt>
                  <dd>{spot.fact}</dd>
                </div>
              </dl>
            </>
          ) : (
            <>
              <p className={styles.kicker}>
                {ISLAND.kicker} · {TEXT.overview}
              </p>
              <h2 className={styles.title}>
                {ISLAND.title[0].trim()} <em>{ISLAND.title[1]}</em>
              </h2>
              <p className={styles.text}>{ISLAND.note}</p>
              <dl className={`${styles.facts} ${styles.grid}`}>
                {ISLAND.facts.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>
        <p className={styles.more} aria-hidden="true">
          ▼
        </p>
      </article>

      <ol className={styles.rail} aria-label={TEXT.rail}>
        {chapter.items.map((entry, position) => (
          <li key={entry.id}>
            <button
              ref={(node) => {
                stopsRef.current[position] = node;
              }}
              type="button"
              className={styles.stop}
              data-on={position === index ? "" : undefined}
              tabIndex={position === index ? 0 : -1}
              aria-label={position === 0 ? `${entry.label}: ${TEXT.overview}` : `${position}. ${entry.label}`}
              aria-current={position === index ? "true" : undefined}
              onClick={() => onChoose(position)}
            >
              {position === 0 ? "Ilha" : position}
            </button>
          </li>
        ))}
      </ol>

      <p className={styles.credit}>{ISLAND.attribution}</p>
    </section>
  );
}
