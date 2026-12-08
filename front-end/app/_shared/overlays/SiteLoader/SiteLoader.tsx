"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { capitalize, numberWords } from "@/app/_shared/lib/data/number-words";
import { getPlace, HOTEL, photoSrc, type PlaceId } from "@/app/_shared/lib/data/places";
import { gsap } from "@/app/_shared/lib/gsap";
import { prefersLessMotion } from "@/app/_shared/lib/motion";
import { inertBehind } from "./loader-inert";
import { LOADER_PHOTO_ATTR, loaderPhotosScript } from "./site-loader-photos";
import { LOADER_DONE, LOADER_RUNNING } from "./site-loader-script";
import styles from "./SiteLoader.module.scss";

/* Os lugares das fatias, na ordem em que aparecem; a contagem da legenda sai deste número. */
const SLICE_PLACES: readonly PlaceId[] = [
  "lobby",
  "pool",
  "restaurant",
  "spa",
  "lookout",
  "suite-falesia",
  "suite-falesia-piscina",
  "villa-enseada",
];

const SLICES = SLICE_PLACES.map((id) => getPlace(id));

/*
 * A tela dura no mínimo MIN_SECONDS, de propósito, mesmo com a rede rápida.
 * Com a rede lenta, ela acompanha a carga real. MAX_SECONDS é só uma rede de
 * segurança para uma rede travada, e EXIT_GUARD_SECONDS fecha a tela se a
 * saída (o voo ou o fade, que levam cerca de 2 s) não terminar. HARD_STOP_MS
 * é a última rede: um relógio de parede, que não depende do ticker do GSAP
 * (uma aba em segundo plano quase não entrega quadros).
 */
const MIN_SECONDS = 1.8;
const MAX_SECONDS = 8;
const EXIT_GUARD_SECONDS = 3;
const HARD_STOP_MS = (MAX_SECONDS + EXIT_GUARD_SECONDS + 2) * 1000;

/*
 * O ritmo, em fração da contagem: cada fatia entra ENTER_STEP depois da
 * anterior; a virada para o hotel começa em TURN, cada camada dela leva
 * TURN_SPAN e acende TURN_STEP depois da anterior.
 */
const ENTER_STEP = 0.06;
const TURN = 0.55;
const TURN_SPAN = 0.3;
const TURN_STEP = 0.03;

/*
 * As fatias e a virada para o hotel andam no compositor (Web Animations), no
 * ritmo mais rápido que a contagem permite: ENTER_STEP de progresso a cada
 * MIN_SECONDS (108 ms entre fatias), e TURN_SPAN / TURN_STEP na virada (540 e
 * 54 ms). Com o GSAP no ticker, cada tarefa longa da montagem da página
 * congelava as fatias no meio do caminho. As curvas são as mesmas do GSAP:
 * expo.out na entrada e power2.out no acerto final.
 */
const ENTER_GAP_MS = ENTER_STEP * MIN_SECONDS * 1000;
const ENTER_MS = 1100;
const TURN_MS = TURN_SPAN * MIN_SECONDS * 1000;
const TURN_GAP_MS = TURN_STEP * MIN_SECONDS * 1000;
const EASE_ENTER = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_SETTLE = "cubic-bezier(0.25, 0.46, 0.45, 0.94)";

/* A contagem anda 7% do que falta por quadro de 60 Hz; um quadro atrasado vale pelos que perdeu (até 10). */
const SMOOTHING = 0.07;
const FRAME_MS = 1000 / 60;
const MAX_FRAMES = 10;

/* Procurar a foto do hero mede caixas (força um layout): no máximo a cada 150 ms. */
const HERO_CHECK_MS = 150;

/*
 * Quanto cada sinal vale na contagem (somam 1). "catalog" é o catálogo de
 * acomodações da API: as seções Suítes e Comparação (e a TV)
 * dependem dele, então a tela só sai depois que ele chega ou falha.
 */
const WEIGHTS = { fonts: 0.2, hero: 0.3, opening: 0.2, page: 0.1, catalog: 0.2 } as const;
type Signal = keyof typeof WEIGHTS;

/* As duas fatias do meio ficam sob o número (com um número ímpar de fatias, a do meio vale pelas duas). */
const COUNT_SLICES = [Math.ceil(SLICES.length / 2) - 1, Math.floor(SLICES.length / 2)];

/* A legenda fica sobre a última fatia e troca de texto na virada para o hotel (TURN). */
const CAPTION_SLICE = SLICES.length - 1;
const CAPTION_PLACES = `${capitalize(numberWords(SLICES.length))} lugares`;
const CAPTION_HOTEL = "Um hotel";

/*
 * A trava da rolagem enquanto a tela está no ar: as teclas que rolam a página
 * e as opções das escutas (na captura, para chegar antes das outras, e não
 * passivas, para o preventDefault valer).
 */
const SCROLL_KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
const BLOCK: AddEventListenerOptions = { capture: true, passive: false };

/* Nada muda depois: o useSyncExternalStore só separa o HTML do servidor (e a hidratação) do resto. */
function noChanges(): () => void {
  return () => {};
}

/*
 * Uma foto da tela de carregamento: só o endereço do arquivo, sem src. O
 * script que vem depois das fotos dá o srcset no peso de "Gráficos"
 * (site-loader-photos.ts). Os atributos que ele põe não existem no React:
 * suppressHydrationWarning evita o aviso da hidratação por eles.
 */
function LoaderPhoto({ src }: { src: string }) {
  return (
    <img
      className={styles.photo}
      {...{ [LOADER_PHOTO_ATTR]: src }}
      alt=""
      decoding="async"
      suppressHydrationWarning
    />
  );
}

/* Prende um valor entre 0 e 1. */
function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/* A contagem como texto de três dígitos, de "000" a "100". */
function percent(progress: number) {
  return String(Math.round(progress * 100)).padStart(3, "0");
}

/*
 * A foto do hero, onde a foto que voa pousa: a marcada com data-hero-photo
 * (o primeiro fragmento da roda) e, de reserva, qualquer foto do hotel na
 * Abertura que esteja na tela. Na TV a Abertura não existe (o coverflow
 * está na tela): sem alvo, a tela só esmaece.
 */
function heroPhoto(): HTMLImageElement | null {
  if (document.documentElement.hasAttribute("data-tv-landing")) return null;

  const images = [
    ...document.querySelectorAll<HTMLImageElement>("#abertura [data-hero-photo] img"),
    ...document.querySelectorAll<HTMLImageElement>(`#abertura img[src*="${HOTEL.photo}"]`),
  ];
  return (
    images.find((image) => {
      const box = image.getBoundingClientRect();
      return box.width > 40 && box.bottom > 0 && box.top < window.innerHeight;
    }) ?? null
  );
}

/*
 * O canto arredondado da foto do hero, para a foto que voa pousar com ele. O
 * border-radius pode estar num dos pais (até 4 níveis acima).
 */
function cornerOf(element: HTMLElement) {
  let node: HTMLElement | null = element;
  for (let depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
    const radius = getComputedStyle(node).borderRadius;
    if (radius && radius !== "0px") return radius;
  }
  return "0px";
}

/*
 * O recorte das fotos (Ajustes) fica salvo no localStorage e o script do
 * <head> o aplica no <html> antes da primeira pintura. A foto do hero herda
 * dele um clip-path; a foto que voa copia esse recorte para pousar igual a ela.
 */
function clipOf(element: HTMLElement) {
  let node: HTMLElement | null = element;
  for (let depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
    const clip = getComputedStyle(node).clipPath;
    if (clip && clip !== "none") return clip;
  }
  return null;
}

/* Os pontos de um recorte polygon() em %, ou null se o recorte for de outro tipo. */
function polygonPoints(clip: string) {
  const match = /^polygon\((.*)\)$/.exec(clip.trim());
  if (!match) return null;
  const points = match[1].split(",").map((pair) => pair.trim().split(/\s+/).map(parseFloat));
  return points.every((point) => point.length === 2 && point.every(Number.isFinite)) ? points : null;
}

/*
 * O mesmo polígono afastado do centro por `spread`: com spread acima de 1 o
 * recorte sobra para fora da foto, e ao voltar a 1 ele fecha no recorte do hero.
 */
function spreadPolygon(points: number[][], spread: number) {
  const coords = points.map(
    ([x, y]) => `${(50 + (x - 50) * spread).toFixed(2)}% ${(50 + (y - 50) * spread).toFixed(2)}%`,
  );
  return `polygon(${coords.join(", ")})`;
}

/*
 * O transform que faz a caixa do hero (box) cobrir a tela inteira, centrada,
 * com a mesma escala nos dois eixos, para a foto não esticar. Animar desse
 * transform até o zero leva a foto da tela cheia até o hero sem recalcular o
 * layout a cada quadro: só muda o transform, nunca top, left, width ou height.
 * A foto que voa entra com um fade por cima da faixa, e a faixa só some
 * depois: assim a troca de enquadramento entre as duas não aparece. A tela
 * medida é a própria tela de carregamento (sem a barra de rolagem, que o
 * innerWidth inclui).
 */
function coverTransform(box: DOMRect, screen: HTMLElement): { x: number; y: number; scale: number } {
  const width = screen.clientWidth || window.innerWidth;
  const height = screen.clientHeight || window.innerHeight;
  return {
    x: width / 2 - (box.left + box.width / 2),
    y: height / 2 - (box.top + box.height / 2),
    scale: Math.max(width / box.width, height / box.height),
  };
}

/* Cancela a rolagem e não deixa o evento chegar às outras escutas. */
function stopScroll(event: Event) {
  event.preventDefault();
  event.stopImmediatePropagation();
}

/* Cancela só as teclas que rolam a página: as outras seguem. */
function stopScrollKeys(event: KeyboardEvent) {
  if (SCROLL_KEYS.has(event.key)) stopScroll(event);
}

/* Liga ou desliga a trava da rolagem: roda, toque, teclas e o overflow do <html>. */
function lockScroll(on: boolean) {
  if (on) {
    window.addEventListener("wheel", stopScroll, BLOCK);
    window.addEventListener("touchmove", stopScroll, BLOCK);
    window.addEventListener("keydown", stopScrollKeys, BLOCK);
  } else {
    window.removeEventListener("wheel", stopScroll, BLOCK);
    window.removeEventListener("touchmove", stopScroll, BLOCK);
    window.removeEventListener("keydown", stopScrollKeys, BLOCK);
  }
  document.documentElement.style.overflow = on ? "hidden" : "";
}

/*
 * A tela de carregamento da landing. O <html> guarda o estado dela em
 * data-site-loader: "running" enquanto o JavaScript cuida da tela e "done"
 * quando ela sai, uma vez só. Se o CSS de segurança já a escondeu (o script
 * chegou tarde), ela termina em silêncio, sem travar a rolagem. Qualquer erro
 * no caminho também termina em finish, para a página nunca ficar presa atrás
 * dela.
 */
export default function SiteLoader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const slicesRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const [gone, setGone] = useState(false);
  const fromServer = useSyncExternalStore(noChanges, () => false, () => true);

  useEffect(() => {
    const root = rootRef.current;
    const strip = slicesRef.current;
    const fly = flyRef.current;
    const count = countRef.current;
    const caption = captionRef.current;
    if (!root || !strip || !fly || !count || !caption) return;

    const html = document.documentElement;
    if (html.dataset.siteLoader === LOADER_DONE) {
      setGone(true);
      return;
    }

    if (getComputedStyle(root).visibility === "hidden") {
      html.dataset.siteLoader = LOADER_DONE;
      setGone(true);
      return;
    }

    const calm = prefersLessMotion();
    const slices = gsap.utils.toArray<HTMLElement>("[data-slice]", strip);
    const hotels = gsap.utils.toArray<HTMLElement>("[data-slice-hotel]", strip);
    const canComposite = typeof Element.prototype.animate === "function";
    const slides = new Map<HTMLElement, Animation>();
    const turns: Animation[] = [];
    const got = new Set<Signal>();
    const entered = new Set<number>();
    const start = performance.now();
    let shown = 0;
    let lastTick = start;
    let heroCheck = -Infinity;
    let heroAsked = false;
    let leaving = false;
    let turned = false;
    let alive = true;
    let done = false;
    let hardStop = 0;
    let flyCall: ReturnType<typeof gsap.delayedCall> | undefined;
    let exitGuard: ReturnType<typeof gsap.delayedCall> | undefined;
    // O que a tela tornou inert atrás dela; finish e a desmontagem devolvem.
    let releaseBehind = () => {};

    const onLoad = () => got.add("page");

    /*
     * Termina a tela, uma vez só: para os relógios e o ticker, solta a
     * rolagem e marca o <html> como "done". Depois de desmontada, não faz nada.
     */
    const finish = () => {
      if (!alive || done) return;
      done = true;
      window.clearTimeout(hardStop);
      gsap.ticker.remove(tick);
      flyCall?.kill();
      exitGuard?.kill();
      window.removeEventListener("load", onLoad);
      lockScroll(false);
      releaseBehind();
      html.dataset.siteLoader = LOADER_DONE;
      setGone(true);
    };

    /* A saída sem voo: a tela só esmaece. */
    const fadeAway = () => {
      if (!alive) return;
      gsap.to(root, { autoAlpha: 0, duration: 0.3, onComplete: finish });
    };

    /*
     * Uma fatia desliza até o lugar. Já andando, segue do ponto em que está,
     * sem salto. Sem Web Animations (navegador antigo), o GSAP faz o mesmo.
     */
    const slideIn = (slice: HTMLElement, index: number, enter: boolean, delayMs = 0) => {
      const ms = enter ? ENTER_MS : 500;
      if (!canComposite) {
        gsap.to(slice, { x: 0, xPercent: 0, duration: ms / 1000, delay: delayMs / 1000, ease: enter ? "expo.out" : "power2.out" });
        return;
      }
      const running = slides.get(slice);
      if (running?.playState === "finished") return;
      const now = getComputedStyle(slice).transform;
      const from = running ? now : `translateX(${index % 2 ? 105 : -105}%)`;
      running?.cancel();
      slides.set(
        slice,
        slice.animate([{ transform: from === "none" ? "translateX(0)" : from }, { transform: "translateX(0)" }], {
          duration: ms,
          delay: delayMs,
          easing: enter ? EASE_ENTER : EASE_SETTLE,
          fill: "both",
        }),
      );
    };

    /*
     * A fatia já está entrando? Vale o relógio da própria animação (o do
     * compositor), não a contagem: é ele que diz se a foto já está sob o
     * número e a legenda.
     */
    const sliceIn = (index: number) => {
      if (calm || entered.has(index)) return true;
      const running = slides.get(slices[index]);
      if (!running) return performance.now() - start >= index * ENTER_GAP_MS;
      return running.currentTime !== null && Number(running.currentTime) >= index * ENTER_GAP_MS;
    };

    /* A virada para a foto do hotel: as camadas acendem em escada, de uma vez, quando a contagem passa de TURN. */
    const turnToHotel = () => {
      if (turned) return;
      turned = true;
      hotels.forEach((layer, index) => {
        turns.push(
          layer.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: TURN_MS,
            delay: index * TURN_GAP_MS,
            easing: "linear",
            fill: "both",
          }),
        );
      });
    };

    /*
     * A saída com voo: a foto do hotel cobre a tela e encolhe até pousar na
     * foto do hero, com o mesmo canto ou recorte dela. Sem hero na tela, só
     * esmaece; qualquer erro termina em finish.
     */
    const flyToHero = () => {
      if (!alive) return;
      try {
        const target = heroPhoto();
        if (!target) return fadeAway();
        const box = target.getBoundingClientRect();
        const clip = clipOf(target);
        const points = clip ? polygonPoints(clip) : null;
        gsap.set(fly, {
          top: box.top,
          left: box.left,
          width: box.width,
          height: box.height,
          transformOrigin: "50% 50%",
          autoAlpha: 0,
        });
        gsap.to(fly, {
          autoAlpha: 1,
          duration: 0.25,
          onComplete: () => gsap.set(strip, { autoAlpha: 0 }),
        });
        gsap.to(root, { backgroundColor: "rgba(0,0,0,0)", duration: 0.45 });
        gsap.fromTo(
          fly,
          { ...coverTransform(box, root), borderRadius: 0 },
          {
            x: 0,
            y: 0,
            scale: 1,
            borderRadius: clip ? 0 : cornerOf(target),
            duration: 0.95,
            ease: "power3.inOut",
            onUpdate() {
              if (points) fly.style.clipPath = spreadPolygon(points, 1 + 2 * (1 - this.ratio));
            },
            onComplete: () => {
              if (clip) fly.style.clipPath = clip;
              gsap.to(fly, { autoAlpha: 0, duration: 0.25, onComplete: finish });
            },
          },
        );
      } catch {
        finish();
      }
    };

    /*
     * Começa a saída: as fatias assentam, o hotel acende, o número e a legenda
     * somem e a foto voa. Com menos movimento, só esmaece. O exitGuard fecha a
     * tela se a saída não terminar.
     */
    const leave = () => {
      if (!alive) return;
      exitGuard = gsap.delayedCall(EXIT_GUARD_SECONDS, finish);
      if (calm) return fadeAway();
      slices.forEach((slice, index) => {
        entered.add(index);
        slideIn(slice, index, false);
      });
      gsap.to(hotels, { opacity: 1, duration: 0.5 });
      gsap.to([count, caption], { autoAlpha: 0, duration: 0.35, delay: 0.55 });
      flyCall = gsap.delayedCall(0.9, flyToHero);
    };

    /* Cada escrita no DOM invalida o estilo: o texto só muda quando muda. */
    const setText = (node: HTMLElement, text: string) => {
      if (node.textContent !== text) node.textContent = text;
    };

    /*
     * Desenha um quadro da contagem: o número, a legenda, se cada um já está
     * sobre uma foto, e a virada para o hotel (no compositor, ou camada a
     * camada quando ele não anima).
     */
    const paint = (progress: number) => {
      setText(count, percent(progress));
      setText(caption, progress < TURN ? CAPTION_PLACES : CAPTION_HOTEL);
      count.toggleAttribute("data-on-photo", COUNT_SLICES.every(sliceIn));
      caption.toggleAttribute("data-on-photo", sliceIn(CAPTION_SLICE));
      if (!calm && canComposite) {
        if (progress >= TURN) turnToHotel();
        return;
      }
      hotels.forEach((layer, index) => {
        const opacity = String(clamp01((progress - TURN - index * TURN_STEP) / TURN_SPAN));
        if (layer.style.opacity !== opacity) layer.style.opacity = opacity;
      });
    };

    /* O sinal "hero": a foto do hero carregada e decodificada (ou com erro, para não prender a tela). */
    const askHero = () => {
      const image = heroPhoto();
      if (!image) {
        if (got.has("opening")) got.add("hero");
        return;
      }
      heroAsked = true;
      const loaded = image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true });
            image.addEventListener("error", () => resolve(), { once: true });
          });
      loaded
        .then(() => image.decode())
        .catch(() => undefined)
        .finally(() => got.add("hero"));
    };

    /*
     * Um quadro do ticker: recolhe os sinais que chegaram, anda a contagem
     * em direção à carga real e começa a saída quando ela chega a 100%.
     *
     * Na TV não existe a Abertura: o coverflow já está pronto quando aparece.
     * O catálogo é a marca data-catalog="ready", que LandingMain e TvLanding
     * põem quando a busca termina (com dados ou erro).
     */
    const tick = () => {
      if (leaving || done) return;
      try {
        const now = performance.now();
        const seconds = (now - start) / 1000;
        const tvReady = html.hasAttribute("data-tv-landing");
        const openingReady =
          tvReady || document.querySelector("#abertura [data-ready]") !== null;
        if (!got.has("opening") && openingReady) got.add("opening");
        if (!got.has("catalog") && document.querySelector('[data-catalog="ready"]')) got.add("catalog");
        const heroDue = now - heroCheck >= HERO_CHECK_MS && document.readyState !== "loading";
        if (!heroAsked && !got.has("hero") && heroDue) {
          heroCheck = now;
          askHero();
        }

        let real = 0;
        got.forEach((signal) => {
          real += WEIGHTS[signal];
        });
        if (seconds >= MAX_SECONDS) real = 1;
        real = Math.min(real, seconds / MIN_SECONDS);

        const frames = Math.min(MAX_FRAMES, Math.max(1, (now - lastTick) / FRAME_MS));
        lastTick = now;
        shown += (real - shown) * (calm ? 1 : 1 - (1 - SMOOTHING) ** frames);
        if (real >= 0.999 && shown > 0.996) shown = 1;
        paint(shown);

        if (shown === 1 && seconds >= MIN_SECONDS) {
          leaving = true;
          leave();
        }
      } catch {
        finish();
      }
    };

    try {
      html.dataset.siteLoader = LOADER_RUNNING;
      hardStop = window.setTimeout(finish, HARD_STOP_MS);
      // Decodifica as fotos antes de aparecerem: sem engasgo quando a fatia entra ou a foto voa.
      root.querySelectorAll("img").forEach((image) => {
        image.decode().catch(() => undefined);
      });
      gsap.set(slices, { x: 0, xPercent: (index: number) => (calm ? 0 : index % 2 ? 105 : -105) });
      if (!calm) slices.forEach((slice, index) => slideIn(slice, index, true, index * ENTER_GAP_MS));
      lockScroll(true);
      releaseBehind = inertBehind(root);
      if (!window.location.hash) window.scrollTo(0, 0);
      Promise.resolve(document.fonts?.ready)
        .catch(() => undefined)
        .finally(() => got.add("fonts"));
      if (document.readyState === "complete") onLoad();
      else window.addEventListener("load", onLoad, { once: true });
      gsap.ticker.add(tick);
    } catch {
      finish();
    }

    return () => {
      alive = false;
      window.clearTimeout(hardStop);
      flyCall?.kill();
      exitGuard?.kill();
      gsap.ticker.remove(tick);
      window.removeEventListener("load", onLoad);
      slides.forEach((animation) => animation.cancel());
      turns.forEach((animation) => animation.cancel());
      gsap.killTweensOf([root, fly, strip, count, caption, ...slices, ...hotels]);
      lockScroll(false);
      releaseBehind();
    };
  }, []);

  if (gone) return null;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      data-loader-screen=""
      style={{ "--slices": SLICES.length } as CSSProperties}
    >
      <p className={styles.status} role="status">
        Carregando o Aegir
      </p>

      <div ref={slicesRef} className={styles.slices} aria-hidden="true">
        {SLICES.map((place, index) => (
          <div
            key={place.id}
            className={styles.slice}
            data-slice=""
            style={{ "--slice": index } as CSSProperties}
          >
            <LoaderPhoto src={photoSrc(place.photo)} />
            <div className={styles.hotel} data-slice-hotel="">
              <LoaderPhoto src={photoSrc(HOTEL.photo)} />
            </div>
          </div>
        ))}
      </div>

      <div ref={flyRef} className={styles.fly} aria-hidden="true">
        <LoaderPhoto src={photoSrc(HOTEL.photo)} />
      </div>

      {fromServer && <script dangerouslySetInnerHTML={{ __html: loaderPhotosScript }} />}

      <span ref={countRef} className={styles.count} aria-hidden="true">
        000
      </span>
      <p ref={captionRef} className={styles.caption} aria-hidden="true">
        {CAPTION_PLACES}
      </p>
    </div>
  );
}
