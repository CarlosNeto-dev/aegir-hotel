"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import FactList from "@/app/_shared/catalog/FactList/FactList";
import { ISLAND, ISLAND_PLACES, SPOT_TYPES, SPOTS, tripTime, type Spot } from "@/app/_shared/lib/data/island";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { islandMapSrc } from "@/app/_shared/lib/photo-quality";
import { usePhotoQuality } from "@/app/_shared/panels/settings-panel/settings-hooks/usePhotoQuality";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import PhotoFragment from "@/app/(landing)/landing-layout/PhotoFragment/PhotoFragment";
import SectionHeading from "@/app/(landing)/landing-layout/LandingMain/main-utils/SectionHeading/SectionHeading";
import IslandRose from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/IslandRose/IslandRose";
import { ISLAND_PHONE, pickIslandMode, type IslandMode } from "./island-mode";
import { startIsland } from "./island-scene";
import styles from "./IslandSection.module.scss";
import { twoDigits } from "@/app/_shared/lib/two-digits";

const TEXT = {
  map: "Mapa de relevo de Milos, com o hotel e os lugares indicados",
  list: "Lugares de Milos",
  index: "Lugares no mapa",
  more: "Detalhes",
  skip: "Pular o mapa",
  end: "Fim do mapa da ilha.",
  fact: "Bom saber",
  from: "A partir do hotel",
  coast: "Costa",
  sea: "Mar Egeu",
  overviewKicker: "Visão geral",
  overviewTitle: [`${capitalize(numberWords(SPOTS.length))} lugares, `, "um caminho."],
  endKicker: "De volta ao hotel",
  endTitle: ["Todos os caminhos ", `voltam ao ${ISLAND.hotel.name}.`],
} as const;

/* A espera entre esvaziar o status e escrever o texto novo nele. */
const SAY_DELAY_MS = 80;

/*
 * A largura da foto de cada cartão (IslandSection.module.scss). Sem
 * movimento, a lista: a foto na largura do cartão. Na cena, em tela larga, o
 * painel (--il-card-w, até 31vw, nunca menos de 34rem); no tablet em pé, o
 * quadradinho ao lado do texto (no máximo 9,6rem); no celular, o cartão
 * aberto, com a foto na largura dele. Antes, a cena estreita pedia a foto de
 * 100vw para um quadrado de 72 px.
 */
const PHOTO_SIZES = {
  static: "(min-width: 1100px) 32vw, (min-width: 768px) 50vw, 100vw",
  pin: "(min-width: 1100px) 32vw, (min-width: 768px) and (min-aspect-ratio: 5/4) 34rem, (min-width: 768px) 9.6rem, 100vw",
} as const satisfies Record<IslandMode, string>;

/* O nome de cada tipo de lugar, pelo id que o lugar guarda. */
const TYPE_LABEL = new Map<string, string>(SPOT_TYPES.map((type) => [type.id, type.label]));

/* "Aeroporto de Milos" vira "Aeroporto": o mapa já é de Milos. */
const POIS = [ISLAND.port, ISLAND.airport].map((place) => place.name.replace(" de Milos", ""));

/* O tipo do lugar, por extenso; vazio se o tipo não tiver nome. */
function kindOf(spot: Spot): string {
  return TYPE_LABEL.get(spot.type) ?? "";
}

/* A costa do lugar: a baía pelo nome dela, as outras como "Costa <lado>". */
function coastOf(spot: Spot): string {
  return spot.coast === "baía" ? ISLAND.bay.name : `${TEXT.coast} ${spot.coast}`;
}

/* O nome de um lugar do mapa; os picos levam a altitude junto. */
function placeText(place: (typeof ISLAND_PLACES)[number]): string {
  return place.kind === "peak" && place.ele ? `${place.name} · ${place.ele} m` : place.name;
}

/*
 * A ilha: Milos num mapa de relevo, com os lugares que os anfitriões indicam.
 * Com movimento, a cena fica presa e a rolagem leva uma câmera de lugar em
 * lugar (o cartão de cada um ao lado). Com menos movimento, o mapa fica
 * parado e os cartões viram uma lista; sem JS, só a lista. No celular, o
 * cartão fica recolhido e "Detalhes" o abre (island-mode.ts).
 */
export default function IslandSection() {
  const [mode, setMode] = useState<IslandMode>("static");
  const [decided, setDecided] = useState(false);
  // Celular ou não, lido uma vez junto com o modo: trocar depois baixaria o mapa de novo.
  const [phone, setPhone] = useState(false);
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const sayTimer = useRef(0);
  const pinned = mode === "pin";
  const mapLevel = usePhotoQuality();

  // O modo certo antes da primeira pintura; muda com a preferência de movimento.
  useLayoutEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMode(pickIslandMode({ lessMotion: prefersLessMotion() }));

    update();
    setPhone(window.matchMedia(ISLAND_PHONE).matches);
    setDecided(true);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  /* Anuncia `text` ao leitor de tela, pelo status escondido da seção. */
  const say = useCallback((text: string) => {
    window.clearTimeout(sayTimer.current);
    setStatus("");
    sayTimer.current = window.setTimeout(() => setStatus(text), SAY_DELAY_MS);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return startIsland(root, mode, say);
  }, [mode, say]);

  return (
    <section
      ref={rootRef}
      id="ilha"
      className={styles.root}
      data-mode={mode}
      data-cue-off
      aria-labelledby="island-title"
    >
      <div className={styles.intro}>
        <SectionHeading id="island-title" kicker={ISLAND.kicker} title={ISLAND.title} note={ISLAND.note} />
      </div>

      {/* A troca de modo monta a cena de novo: nenhum estilo de um modo sobra no outro. */}
      <div key={mode} className={styles.scene} data-il-scene="">
        <div className={styles.stage} data-il-stage="">
          <div className={styles.sea} aria-hidden="true">
            <canvas className={styles.pad} data-il-pad="light" width={1} height={1} />
            <canvas className={`${styles.pad} ${styles.dark}`} data-il-pad="dark" width={1} height={1} />
            <div
              className={styles.world}
              data-il-world=""
              style={{ width: ISLAND.map.width, height: ISLAND.map.height }}
            >
              {/*
                O mapa vai no tamanho nativo (3600 px), sem next/image: a câmera só muda o transform.
                Ele só entra depois que o cliente escolhe o modo: no HTML do servidor, o navegador já
                começaria a baixar os 2 mapas antes de saber a largura. Os dois são lazy: o do tema
                atual baixa perto da seção, e o do outro tema (display: none) só depois, pelo
                island-scene.ts. O peso segue "Gráficos", e o celular leva o mapa menor.
              */}
              {decided && (
                <>
                  <img
                    className={styles.map}
                    data-il-img="light"
                    src={islandMapSrc(ISLAND.map.light, mapLevel, phone)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <img
                    className={`${styles.map} ${styles.dark}`}
                    data-il-img="dark"
                    src={islandMapSrc(ISLAND.map.dark, mapLevel, phone)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                </>
              )}
            </div>
            <svg className={styles.over} focusable="false">
              <g className={styles.routes} data-il-routes="">
                {SPOTS.map((spot) => (
                  <path key={spot.id} className={`${styles.route} ${styles.routeAll}`} pathLength={1} data-il-route-all="" />
                ))}
              </g>
              <path className={`${styles.route} ${styles.halo}`} pathLength={1} data-il-route="" />
              <path className={styles.route} pathLength={1} data-il-route="" />
              <g>
                {SPOTS.map((spot) => (
                  <line key={spot.id} className={styles.leader} style={{ display: "none" }} data-il-leader="" />
                ))}
              </g>
              <g>
                {SPOTS.map((spot) => (
                  <circle key={spot.id} className={styles.true} r={2} style={{ display: "none" }} data-il-true="" />
                ))}
              </g>
              {POIS.map((name) => (
                <circle key={name} className={styles.poiDot} r={3} data-il-poi-dot="" />
              ))}
              <circle className={styles.hotelRing} r={9} data-il-hotel-ring="" />
              <circle className={styles.hotelDot} r={4.5} data-il-hotel-dot="" />
            </svg>
          </div>

          <div className={styles.labels} aria-hidden="true">
            <span className={styles.hotel} data-il-hotel="">
              {ISLAND.hotel.name}
            </span>
            {POIS.map((name) => (
              <span key={name} className={`${styles.label} ${styles.poi}`} data-il-poi="">
                {name}
              </span>
            ))}
            <span className={`${styles.label} ${styles.bay}`} data-il-bay="">
              {ISLAND.bay.name}
            </span>
            <span className={styles.label} data-il-sea="">
              {TEXT.sea}
            </span>
            {ISLAND_PLACES.map((place) => (
              <span key={place.name} className={`${styles.label} ${styles[place.kind]}`} data-il-place="">
                {placeText(place)}
              </span>
            ))}
          </div>

          <div className={styles.deco} data-il-deco="">
            <IslandRose />
            <p className={styles.credit} data-il-credit="">
              <a href={ISLAND.attributionHref} target="_blank" rel="noopener noreferrer">
                {ISLAND.attribution}
              </a>
            </p>
          </div>

          <div
            className={styles.pins}
            role="group"
            aria-label={TEXT.map}
            aria-hidden={pinned || undefined}
            data-il-pins=""
          >
            {SPOTS.map((spot, index) => (
              <button
                key={spot.id}
                type="button"
                className={styles.pin}
                aria-label={`${twoDigits(index + 1)}. ${spot.name}. ${kindOf(spot)}.`}
                aria-pressed={pinned ? undefined : false}
                tabIndex={pinned ? -1 : undefined}
                data-index={index}
                data-il-pin=""
              >
                <span className={styles.chip} data-il-chip="">
                  {twoDigits(index + 1)}
                </span>
                <span className={styles.name} aria-hidden="true" data-il-name="">
                  {spot.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.hud}>
          <div className={styles.free} aria-hidden="true" data-il-free="" />
          <nav className={styles.index} aria-label={TEXT.index} data-il-index="">
            <ol className={styles.indexList} data-il-index-list="">
              {SPOTS.map((spot, index) => (
                <li key={spot.id}>
                  <button
                    type="button"
                    className={styles.dot}
                    aria-label={`${twoDigits(index + 1)}. ${spot.name}`}
                    tabIndex={index === 0 ? 0 : -1}
                    data-step={index + 1}
                    data-il-dot=""
                  >
                    {twoDigits(index + 1)}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className={styles.skip} data-il-skip="">
              {TEXT.skip}
            </button>
          </nav>

          <div className={styles.panel}>
            {/* No celular, o cartão recolhido abre por aqui (island-scene.ts); fora dele, some. */}
            <button type="button" className={styles.more} aria-expanded="false" data-il-more="">
              <span>{TEXT.more}</span>
              <svg className={styles.chevron} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
                <path d="M2.5 7.5 6 4l3.5 3.5" />
              </svg>
            </button>
            <div className={styles.cards} aria-hidden={pinned || undefined} data-il-cards="">
              <article className={styles.card} tabIndex={-1} data-il-card="">
                <div className={styles.cardHead}>
                  <p className={styles.kicker}>{TEXT.overviewKicker}</p>
                  <h3 className={styles.cardTitle}>
                    {TEXT.overviewTitle[0]}
                    <em>{TEXT.overviewTitle[1]}</em>
                  </h3>
                </div>
                <p className={styles.cardText} data-il-text="">{ISLAND.lead}</p>
                <div className={styles.cardFoot}>
                  <div className={styles.cardFacts}>
                    <FactList facts={ISLAND.facts} />
                  </div>
                  <p className={styles.cardCredit}>{ISLAND.attribution}</p>
                </div>
              </article>

              {SPOTS.map((spot, index) => (
                <article key={spot.id} className={`${styles.card} ${styles.spot}`} tabIndex={-1} data-il-card="">
                  <div className={styles.media}>
                    <PhotoFragment
                      className={styles.photo}
                      photo={spot.photo}
                      shard={shardFor(index)}
                      alt={spot.photoAlt}
                      sizes={PHOTO_SIZES[mode]}
                    />
                  </div>
                  <div className={styles.cardHead}>
                    <p className={styles.meta}>
                      <span className={styles.num}>{twoDigits(index + 1)}</span>
                      <span className={styles.kind}>{`${kindOf(spot)} · ${coastOf(spot)}`}</span>
                      <span className={styles.trip}>{`${ISLAND.modes[spot.mode]} · ${tripTime(spot.minutes)}`}</span>
                    </p>
                    <h3 className={styles.cardTitle}>{spot.name}</h3>
                  </div>
                  <p className={styles.cardText} data-il-text="">{spot.summary}</p>
                  <dl className={styles.facts}>
                    <div className={styles.fact}>
                      <dt>{TEXT.fact}</dt>
                      <dd>{spot.fact}</dd>
                    </div>
                    <div>
                      <dt>
                        <span>{TEXT.from}</span>
                        <span className={styles.badge}>{`${ISLAND.modes[spot.mode]} · ${tripTime(spot.minutes)}`}</span>
                      </dt>
                      <dd>{spot.from}</dd>
                    </div>
                  </dl>
                </article>
              ))}

              <article className={styles.card} tabIndex={-1} data-il-card="">
                <div className={styles.cardHead}>
                  <p className={styles.kicker}>{TEXT.endKicker}</p>
                  <h3 className={styles.cardTitle}>
                    {TEXT.endTitle[0]}
                    <em>{TEXT.endTitle[1]}</em>
                  </h3>
                </div>
                <p className={styles.cardText} data-il-text="">{ISLAND.travelNote}</p>
                <div className={styles.cardFoot}>
                  <p className={styles.cta}>{ISLAND.cta}</p>
                  <p className={styles.cardCredit}>{ISLAND.attribution}</p>
                </div>
              </article>
            </div>
          </div>
        </div>
      </div>

      {/* A mesma informação em lista, para o leitor de tela, quando os cartões viram a cena. */}
      <div className={styles.hidden} hidden={!pinned}>
        <p>{ISLAND.lead}</p>
        <FactList facts={ISLAND.facts} />
        <ol aria-label={TEXT.list}>
          {SPOTS.map((spot, index) => (
            <li key={spot.id}>
              <h3>{`${twoDigits(index + 1)}. ${spot.name}`}</h3>
              <p>{`${kindOf(spot)} · ${coastOf(spot)}. ${spot.summary}`}</p>
              <p>{`${TEXT.fact}: ${spot.fact}`}</p>
              <p>{`${TEXT.from}: ${spot.from}`}</p>
            </li>
          ))}
        </ol>
        <p>{`${ISLAND.travelNote} ${ISLAND.cta}`}</p>
        <p>{ISLAND.attribution}</p>
      </div>
      <p className={`${styles.hidden} ${styles.end}`} tabIndex={-1} data-il-end="">
        {TEXT.end}
      </p>
      <p className={styles.hidden} role="status">
        {status}
      </p>
    </section>
  );
}
