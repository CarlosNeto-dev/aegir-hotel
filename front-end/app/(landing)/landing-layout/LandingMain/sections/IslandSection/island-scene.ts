import { ISLAND, ISLAND_PLACES, SPOTS } from "@/app/_shared/lib/data/island";
import { gsap, ScrollTrigger } from "@/app/_shared/lib/gsap";
import { headerBottom } from "@/app/_shared/lib/header-bottom";
import { sceneRun } from "@/app/_shared/lib/motion";
import { clamp, ease, lerp } from "@/app/_shared/lib/scroll-frame";
import { anchorTop, focusSection, jumpTo, scrollNow, scrollToY, setHash } from "@/app/_shared/lib/section-nav";
import { LOADER_DONE } from "@/app/_shared/overlays/SiteLoader/site-loader-script";
import {
  flight,
  mixCam,
  overviewCamera,
  stepCameras,
  toScreen,
  zoomPath,
  type Camera,
  type Free,
  type ZoomPath,
} from "./island-camera";
import {
  besideRose,
  labelSide,
  nameBox,
  obstacles,
  seenAt,
  settle,
  spread,
  touches,
  type Rect,
  type Side,
} from "./island-labels";
import { IMG_PER_UNIT, openPath, WORLD, type Point } from "./island-map";
import { PAD, padPixels } from "./island-sea";
import { foldsCards, ISLAND_PHONE, type IslandMode } from "./island-mode";

/*
 * O motor do mapa da ilha: mede o palco, calcula as câmeras e escreve os
 * estilos a cada quadro. As contas ficam nos módulos puros (island-*.ts).
 *
 * - "pin": a cena presa (sticky). A rolagem leva a câmera de passo em passo
 *   (0 = a ilha inteira, 1…n = um lugar cada, n + 1 = a ilha de novo); em
 *   cada passo há uma parada (HOLD) e depois o voo. Um clique num número ou
 *   no índice faz um voo próprio, que leva a rolagem junto.
 * - "static": o mapa inteiro parado e os cartões em lista; um clique num
 *   número desenha o caminho e leva ao cartão.
 *
 * O componente rende todo o HTML; o motor só acha os nós pelos data-il-*.
 */


/*
 * Um nome do mapa (porto, aeroporto, baía, mar, lugares) ou o selo do hotel:
 * o tamanho medido no measure() e se está escondido agora.
 */
type Tag = { el: HTMLElement; w: number; h: number; off: boolean };

/* O nome ao lado de um número: o tamanho medido e o lado e o afastamento do último quadro. */
type Name = { el: HTMLElement; w: number; h: number; side: Side | ""; push: number };

/* O deslocamento de cada número em relação ao lugar real, em px de tela. */
type Offsets = readonly Point[];

/*
 * O voo de um clique: o passo de chegada, o caminho da câmera, o progresso
 * (p.t, de 0 a 1), a rolagem de yFrom a yTo e de onde os números partem.
 */
type Fly = {
  step: number;
  path: ZoomPath;
  p: { t: number };
  yFrom: number;
  yTo: number;
  lastY: number;
  offFrom: Offsets;
  scaleFrom: number;
  tween: gsap.core.Tween | null;
};

/* Um voo interrompido: de onde a câmera e os números partem para encontrar a rolagem. */
type Blend = { cam: Camera; off: Offsets; scale: number; t0: number };

/* O último passo: a ilha inteira de novo, depois do último lugar. */
const LAST = SPOTS.length + 1;

/* A fração de cada passo em que a câmera fica parada, antes do voo para o próximo. */
const HOLD = 0.38;

/* A rolagem que sobra depois do último passo, em passos, antes de a cena se soltar. */
const TAIL = 0.55;

/* Até essa largura (px), a mola do scrub é mais curta. */
const COMPACT = 720;

/*
 * Na régua única, cada ponto vale meio passo: o voo de um ponto ao outro é
 * curto, e com um passo inteiro o mapa se arrastava.
 */
const SPOT_STEP = 0.5;

/* A distância, em px, entre o ponto do hotel e o selo com o nome. */
const BADGE_GAP = 15;

/* Quanto dura a passagem da câmera de um voo interrompido para a da rolagem. */
const BLEND_MS = 600;

/* Quanto tempo a câmera fica parada até o relevo ser redesenhado nítido. */
const SETTLE_MS = 250;

/* O cartão leva 120 ms + 550 ms para entrar; uma troca antes disso é parada. */
const QUICK_CARD_MS = 670;

/* A tela larga do SCSS: o cartão à esquerda, de cima a baixo. */
const WIDE = "(min-width: 1100px), (min-width: 768px) and (min-aspect-ratio: 5 / 4)";

/* No celular, o painel muda para a altura do cartão novo junto com a troca. */
const PANEL_S = 0.5;

/* As teclas que rolam a página: no meio do voo de um clique, elas o cancelam. */
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

/* Duas casas decimais, já como texto, para os estilos e os atributos do SVG. */
function fix(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/* O translate3d, em px, que a cena usa em tudo o que posiciona. */
function translate(x: number, y: number): string {
  return `translate3d(${fix(x)}px,${fix(y)}px,0)`;
}

/* O lugar de um passo (o passo 1 é o lugar 0), ou -1 nos passos da ilha inteira. */
function spotOf(step: number): number {
  return step >= 1 && step <= SPOTS.length ? step - 1 : -1;
}

/*
 * Roda `run` num momento ocioso do navegador; onde não há
 * requestIdleCallback, depois de 200 ms. Devolve o cancelamento.
 */
function idle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 200);
  return () => window.clearTimeout(id);
}

/*
 * O último recurso de um cartão que nem sem foto cabe (celular baixo, como o
 * iPhone 4): o texto fica com as linhas que cabem, com reticências. Antes, o
 * painel rolava por dentro, e o dedo rolava o cartão em vez da cena.
 */
function clampCard(card: HTMLElement, room: number): void {
  const text = card.querySelector<HTMLElement>("[data-il-text]");
  if (!text) return;

  const style = getComputedStyle(text);
  const size = parseFloat(style.fontSize);
  const height = parseFloat(style.lineHeight);
  const line = Number.isNaN(height) ? size * 1.2 : height;
  const fit = (least: number) => {
    const rest = card.offsetHeight - text.offsetHeight;
    const lines = Math.max(least, Math.floor((room - rest) / line));
    card.style.setProperty("--il-lines", String(lines));
  };
  card.setAttribute("data-clamp", "");
  fit(2);

  // Ainda alto: as respostas do "De lá" também ficam em duas linhas, e o
  // texto pode ficar com uma só.
  if (card.offsetHeight <= room) return;
  card.setAttribute("data-clamp", "all");
  fit(1);
}

/* Roda `run` quando a tela de carregamento já saiu (o mapa pesado não trava a entrada). */
function afterLoader(run: () => void): () => void {
  const html = document.documentElement;
  const done = () => html.dataset.siteLoader === LOADER_DONE || !document.querySelector("[data-loader-screen]");
  if (done()) {
    run();
    return () => {};
  }
  const observer = new MutationObserver(() => {
    if (!done()) return;
    observer.disconnect();
    run();
  });
  observer.observe(html, { attributes: true, attributeFilter: ["data-site-loader"] });
  return () => observer.disconnect();
}

/* Roda `run` uma vez, quando `element` chega a uma tela de distância da janela. */
function whenNear(element: Element, run: () => void): () => void {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      run();
    },
    { rootMargin: "100% 0px" },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

/*
 * O mar além da imagem: a imagem reduzida, com a borda de dentro estendida,
 * borrada e levada até a cor do canto (o mar aberto), numa tela pequena.
 */
function buildPad(canvas: HTMLCanvasElement, img: HTMLImageElement): void {
  const { sw, sh, q } = PAD;
  const small = document.createElement("canvas");
  small.width = sw;
  small.height = sh;
  const sctx = small.getContext("2d", { willReadFrequently: true });
  const one = document.createElement("canvas");
  one.width = 1;
  one.height = 1;
  const octx = one.getContext("2d", { willReadFrequently: true });
  const width = sw + q * 2;
  const height = sh + q * 2;
  const flat = document.createElement("canvas");
  flat.width = width;
  flat.height = height;
  const fctx = flat.getContext("2d");
  const ctx = canvas.getContext("2d");
  if (!sctx || !octx || !fctx || !ctx) return;

  sctx.imageSmoothingQuality = "high";
  // Borrada antes de estender: a borda vira um tom contínuo, sem riscos.
  sctx.filter = "blur(2px)";
  sctx.drawImage(img, 0, 0, sw, sh);
  sctx.filter = "none";
  octx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
  const corner = octx.getImageData(0, 0, 1, 1).data;
  const deep = [corner[0], corner[1], corner[2]] as const;

  const out = fctx.createImageData(width, height);
  out.data.set(padPixels(sctx.getImageData(0, 0, sw, sh).data, deep));
  fctx.putImageData(out, 0, 0);

  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.fillStyle = `rgb(${deep[0]},${deep[1]},${deep[2]})`;
  ctx.fillRect(0, 0, width, height);
  ctx.filter = "blur(5px)";
  ctx.drawImage(flat, 0, 0);
  ctx.filter = "none";
  canvas.setAttribute("data-ready", "");
}

/*
 * Liga o mapa dentro de `root` no modo dado; `say` anuncia o lugar ao leitor
 * de tela. Devolve a limpeza.
 */
export function startIsland(root: HTMLElement, mode: IslandMode, say: (text: string) => void): () => void {
  const pinned = mode === "pin";
  const one = <T extends Element = HTMLElement>(name: string) => root.querySelector<T>(`[data-il-${name}]`);
  const many = <T extends Element = HTMLElement>(name: string) =>
    Array.from(root.querySelectorAll<T>(`[data-il-${name}]`));

  const scene = one("scene");
  const stage = one("stage");
  const worldLayer = one("world");
  const deco = one("deco");
  const rose = one("rose");
  const credit = one("credit");
  const pinsBox = one("pins");
  const freeCell = one("free");
  const indexNav = one("index");
  const indexList = one("index-list");
  const skipButton = one<HTMLButtonElement>("skip");
  const cardsBox = one("cards");
  const moreButton = one<HTMLButtonElement>("more");
  const endMark = one("end");
  const allRoutes = one<SVGGElement>("routes");
  const hotelRing = one<SVGCircleElement>("hotel-ring");
  const hotelDot = one<SVGCircleElement>("hotel-dot");
  const hotelEl = one("hotel");
  const bayEl = one("bay");
  const seaEl = one("sea");
  if (
    !scene ||
    !stage ||
    !worldLayer ||
    !deco ||
    !rose ||
    !credit ||
    !pinsBox ||
    !freeCell ||
    !indexNav ||
    !indexList ||
    !skipButton ||
    !cardsBox ||
    !moreButton ||
    !endMark ||
    !allRoutes ||
    !hotelRing ||
    !hotelDot ||
    !hotelEl ||
    !bayEl ||
    !seaEl
  ) {
    return () => {};
  }

  const pads = many<HTMLCanvasElement>("pad");
  const images = many<HTMLImageElement>("img");
  const allPaths = many<SVGPathElement>("route-all");
  const routeNodes = many<SVGPathElement>("route");
  const leaders = many<SVGLineElement>("leader");
  const trues = many<SVGCircleElement>("true");
  const poiDots = many<SVGCircleElement>("poi-dot");
  const pins = many<HTMLButtonElement>("pin");
  const chips = many("chip");
  const names: Name[] = many("name").map((el) => ({ el, w: 0, h: 0, side: "", push: 0 }));
  const dots = many<HTMLButtonElement>("dot");
  const cards = many("card");
  const tag = (el: HTMLElement): Tag => ({ el, w: 0, h: 0, off: false });
  const hotelBadge = tag(hotelEl);
  const poiTags = many("poi").map(tag);
  const bayTag = tag(bayEl);
  const seaTag = tag(seaEl);
  const placeTags = many("place").map(tag);
  const mapTags = [...poiTags, bayTag, seaTag, ...placeTags];
  /* Os nomes do mapa por importância: quem cai sobre outro some. */
  const placeOrder = ISLAND_PLACES.map((_, i) => i).sort((a, b) => ISLAND_PLACES[a].rank - ISLAND_PLACES[b].rank);

  const state = {
    step: -1,
    card: -1,
    selected: -1,
    current: -1,
    route: -1,
    W: 0,
    H: 0,
    free: null as Free | null,
    cams: [] as Camera[],
    offs: [] as Offsets[],
    scales: [] as number[],
    blocks: [] as Rect[],
    chip: 26,
    cam: null as Camera | null,
    base: 1,
    /* Acima disso o header flutuante cobre o mapa (só na cena presa). */
    limit: -Infinity,
    /* Deslocamento e escala dos números no último quadro (o voo parte deles). */
    lastOff: null as Offsets | null,
    lastScale: 1,
    /* A rosa dos ventos (os nomes do mapa a evitam) e a faixa dos pontos laterais. */
    roseBox: null as Rect | null,
    band: null as Rect | null,
    allOn: false,
  };
  const badge = { x: 0, y: 0, seen: 1, v: 1, below: false, want: false, tween: null as gsap.core.Timeline | null };
  const proxy = { u: 0 };
  /* As caixas dos números visíveis no quadro atual (os nomes do mapa se escondem debaixo deles). */
  const pinBoxes: Rect[] = [];
  const cleanups: (() => void)[] = [];
  let trigger: ScrollTrigger | null = null;
  let tween: gsap.core.Tween | null = null;
  let fly: Fly | null = null;
  let blend: Blend | null = null;
  /* O cartão saiu no começo de um voo: o próximo só entra (sem troca). */
  let cardGone = false;
  let lastCard = 0;
  let lastPin = 0;
  let blendFrame = 0;
  let staticFrame = 0;
  /* No celular, o cartão da vez está aberto ("Detalhes")? */
  let open = false;

  /* Ouve um evento e guarda a remoção para a limpeza. */
  const listen = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => {
    target.addEventListener(type, handler);
    cleanups.push(() => target.removeEventListener(type, handler));
  };

  /* Um ponto do mundo na tela, com a câmera dada. */
  const screen = (cam: Camera, p: Point) => toScreen(cam, state.free as Free, p);

  // ---- medidas -------------------------------------------------------------

  /* A rosa fica parada no canto de cima à direita da área livre (no celular, sem crédito, à esquerda). */
  function placeRose() {
    const free = state.free;
    const d = rose!.getBoundingClientRect().width;
    state.roseBox = null;
    rose!.style.transform = "";
    if (!free || !d) return;
    const top = Math.max(free.y, state.limit);
    const room = free.y + free.h - (credit!.offsetHeight ? credit!.offsetHeight + 12 : 0) - top;
    if (room < d) {
      rose!.setAttribute("data-off", "");
      return;
    }
    rose!.removeAttribute("data-off");
    const x = credit!.offsetWidth ? free.x + free.w - d : free.x;
    rose!.style.transform = translate(x - free.x, top - free.y);
    state.roseBox = { x: x - 6, y: top - 6, w: d + 12, h: d + 12 };
  }

  /* Mede a cena e calcula as câmeras de todos os passos (uma vez por tamanho de tela, nunca na rolagem). */
  function measure(): boolean {
    const W = stage!.clientWidth;
    const H = stage!.clientHeight;
    if (!W || !H) return false;
    state.W = W;
    state.H = H;
    // Mede com o painel na altura natural (a do cartão mais alto): o mapa, o
    // índice e o cartão ficam medidos no pior caso; a altura do cartão da vez
    // volta no fim (fitPanel).
    gsap.killTweensOf(cardsBox!);
    cardsBox!.style.removeProperty("height");
    // No celular, a área do mapa é medida com o cartão recolhido (o caso de sempre).
    root.toggleAttribute("data-fold", folds());
    showOpen(false);

    if (pinned) {
      const s = stage!.getBoundingClientRect();
      const g = freeCell!.getBoundingClientRect();
      state.free = { x: g.left - s.left, y: g.top - s.top, w: Math.max(g.width, 120), h: Math.max(g.height, 120) };
    } else {
      const padX = Math.max(16, W * 0.05);
      const padTop = Math.max(36, H * 0.12);
      const padBottom = Math.max(44, H * 0.12);
      state.free = { x: padX, y: padTop, w: W - padX * 2, h: H - padTop - padBottom };
    }
    const free = state.free;
    state.limit = pinned ? headerBottom() + 8 : -Infinity;
    deco!.style.left = `${fix(free.x)}px`;
    deco!.style.top = `${fix(free.y)}px`;
    deco!.style.width = `${fix(free.w)}px`;
    deco!.style.height = `${fix(free.h)}px`;

    const narrow = free.w < 560;
    root.toggleAttribute("data-narrow", narrow);
    state.chip = chips[0]?.offsetWidth || 26;
    names.forEach((name) => {
      name.w = name.el.offsetWidth;
      name.h = name.el.offsetHeight;
    });

    const base = overviewCamera(WORLD.island, free);
    state.base = base.z;
    // Lugares colados (Tripiti) pedem mais zoom; o teto é 1 px de tela por px da imagem de relevo.
    state.cams = stepCameras(WORLD.spots, WORLD.nearest, base, {
      minSep: Math.max(narrow ? 60 : 76, state.chip * 2.4),
      zMax: Math.max(IMG_PER_UNIT, base.z * 1.6),
    });
    // Na ilha inteira o número encolhe um pouco, nunca abaixo de 24 px.
    const small = Math.min(1, Math.max(0.84, 24 / state.chip));
    state.scales = state.cams.map((_, k) => (k === 0 || k === LAST ? small : 1));
    state.offs = state.cams.map((cam, k) => {
      const size = state.chip * state.scales[k];
      const fixed = obstacles(screen(cam, WORLD.hotel), WORLD.pois.map((p) => screen(cam, p)), size);
      return settle(
        WORLD.spots.map((p) => screen(cam, p)),
        free,
        size,
        fixed,
      );
    });

    // O cartão mais alto não cabe no painel? Na tela larga, a foto de todos vira
    // antes uma faixa baixa. Depois, só quem ainda não cabe perde o "Bom saber"
    // (ou a ficha da ilha) e, se nem assim couber, a foto.
    root.removeAttribute("data-fit");
    cards.forEach((card) => {
      card.removeAttribute("data-fit");
      card.removeAttribute("data-clamp");
      card.style.removeProperty("--il-lines");
    });
    // A pergunta é a altura de cada cartão, e não o scrollHeight do painel: no
    // celular o cartão alto sobra para cima (alinhado embaixo), e o que sobra
    // para cima não entra no scrollHeight.
    // No celular, recolhido o cartão cabe sempre: o que conta é ele aberto.
    cards.forEach((card) => card.setAttribute("data-open", ""));
    const room = cardsBox!.clientHeight;
    if (pinned && cards.some((card) => card.offsetHeight > room + 1)) {
      if (window.matchMedia(WIDE).matches) root.setAttribute("data-fit", "tight");
      cards.forEach((card) => {
        if (card.offsetHeight <= room) return;
        card.setAttribute("data-fit", "tight");
        if (card.offsetHeight > room) card.setAttribute("data-fit", "tighter");
        if (card.offsetHeight > room) clampCard(card, room);
      });
    }
    cards.forEach((card) => card.removeAttribute("data-open"));

    [...mapTags, hotelBadge].forEach((item) => {
      item.w = item.el.offsetWidth;
      item.h = item.el.offsetHeight;
    });

    // O que os nomes do mapa não podem cobrir: o crédito e, na cena presa, o índice, o cartão,
    // a faixa do header, a cápsula de ajustes e os pontos laterais (estes dois fixos na janela).
    const s = stage!.getBoundingClientRect();
    const blockers = pinned ? [credit!, indexNav!, cardsBox!] : [credit!];
    state.blocks = [];
    blockers.forEach((node) => {
      const r = node.getBoundingClientRect();
      if (r.width && r.height) state.blocks.push({ x: r.left - s.left - 6, y: r.top - s.top - 6, w: r.width + 12, h: r.height + 12 });
    });
    state.band = null;
    if (pinned) {
      state.blocks.push({ x: 0, y: -100, w: W, h: 100 + state.limit + 8 });
      const capsule = document.querySelector("[data-settings-capsule]")?.getBoundingClientRect();
      if (capsule && capsule.width && capsule.height) {
        state.blocks.push({ x: capsule.left - 8, y: capsule.top - 8, w: capsule.width + 16, h: capsule.height + 16 });
      }
      let band: { x0: number; y0: number; x1: number; y1: number } | null = null;
      document.querySelectorAll("[data-aside-dot]").forEach((node) => {
        const r = node.getBoundingClientRect();
        if (!r.width || !r.height) return;
        band = {
          x0: Math.min(band?.x0 ?? Infinity, r.left),
          y0: Math.min(band?.y0 ?? Infinity, r.top),
          x1: Math.max(band?.x1 ?? -Infinity, r.right),
          y1: Math.max(band?.y1 ?? -Infinity, r.bottom),
        };
      });
      if (band) {
        const { y0, x1, y1 } = band;
        state.band = { x: 0, y: y0 - 24, w: x1 + 24, h: y1 - y0 + 48 };
        state.blocks.push(state.band);
      }
    }
    placeRose();

    // Índice: se os números não cabem na pílula, eles estreitam; se ainda não cabem, a faixa rola.
    const crowded = () => indexList!.scrollWidth > indexList!.clientWidth + 1;
    indexNav!.removeAttribute("data-compact");
    indexList!.removeAttribute("data-overflow");
    if (pinned && crowded()) {
      indexNav!.setAttribute("data-compact", "");
      if (crowded()) indexList!.setAttribute("data-overflow", "");
    }
    showOpen(open);
    fitPanel(false);
    return true;
  }

  /* O cartão recolhe nesta tela? (o celular, na cena presa) */
  function folds() {
    return foldsCards({ mode, phone: window.matchMedia(ISLAND_PHONE).matches });
  }

  /* Marca o cartão da vez como aberto ou não, e o botão "Detalhes" junto. */
  function showOpen(value: boolean) {
    cards.forEach((card, k) => card.toggleAttribute("data-open", value && k === state.card));
    moreButton!.setAttribute("aria-expanded", String(value));
  }

  /*
   * Abre ou recolhe o cartão da vez, como uma gaveta: ele cresce para cima a
   * partir da faixa. Recolhendo, o painel desce primeiro e o resto do cartão
   * só sai no fim (sumir antes deixaria o vidro vazio descendo).
   */
  function setOpen(value: boolean) {
    if (!folds() || value === open || !cards[state.card]) return;
    open = value;
    const card = cards[state.card];
    gsap.killTweensOf(cardsBox!);
    if (value) {
      showOpen(true);
      fitPanel(true);
      return;
    }
    moreButton!.setAttribute("aria-expanded", "false");
    card.removeAttribute("data-open");
    const height = card.offsetHeight;
    card.setAttribute("data-open", "");
    gsap.to(cardsBox!, {
      height,
      duration: PANEL_S,
      ease: "power3.inOut",
      onComplete: () => {
        if (!open) card.removeAttribute("data-open");
      },
    });
  }

  /*
   * No celular, os cartões dividem a mesma célula, e o painel teria sempre a
   * altura do mais alto: um cartão curto deixava um vão entre o índice e ele.
   * O painel segue a altura do cartão da vez; na troca, ela anda junto com o
   * cartão (o índice desce ou sobe com ela). Na tela larga, nada muda.
   */
  function fitPanel(animate: boolean) {
    const card = cards[state.card];
    gsap.killTweensOf(cardsBox!);
    if (!pinned || !card || window.matchMedia(WIDE).matches) {
      cardsBox!.style.removeProperty("height");
      return;
    }
    const height = card.offsetHeight;
    if (animate) gsap.to(cardsBox!, { height, duration: PANEL_S, ease: "power3.inOut" });
    else gsap.set(cardsBox!, { height });
  }

  // ---- quadro --------------------------------------------------------------

  /*
   * Enquanto a câmera anda, a imagem do relevo vira uma camada própria da
   * placa de vídeo (will-change): o navegador só a reescala, sem redesenhar
   * 3600 px de relevo com máscara a cada quadro (era o que engasgava). Parada
   * por SETTLE_MS, ela volta ao normal e é redesenhada uma vez, nítida.
   */
  let settleTimer = 0;
  function moving() {
    if (!worldLayer!.style.willChange) worldLayer!.style.willChange = "transform";
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      worldLayer!.style.willChange = "";
    }, SETTLE_MS);
  }

  /* A câmera move a imagem: só transform (translate + scale). O mar de fora anda junto. */
  function placeWorld(cam: Camera) {
    moving();
    const free = state.free as Free;
    const ox = free.x + free.w / 2 - cam.x * cam.z;
    const oy = free.y + free.h / 2 - cam.y * cam.z;
    const k = cam.z / IMG_PER_UNIT;
    worldLayer!.style.transform = `${translate(ox, oy)} scale(${k.toFixed(5)})`;
    const kx = (k * ISLAND.map.width) / PAD.sw;
    const ky = (k * ISLAND.map.height) / PAD.sh;
    const padTransform = `${translate(ox - PAD.q * kx, oy - PAD.q * ky)} scale(${kx.toFixed(4)},${ky.toFixed(4)})`;
    pads.forEach((pad) => {
      if (pad.width > 1) pad.style.transform = padTransform;
    });
  }

  /* Um caminho do mundo como o `d` de um path SVG, já na tela. */
  const screenPath = (cam: Camera, points: readonly Point[]) => openPath(points.map((p) => screen(cam, p)));

  /* Os caminhos seguem a câmera: o atual e, no fim, todos. */
  function paintRoutes(cam: Camera | null) {
    if (!cam || !state.free) return;
    if (state.route !== -1) {
      const d = screenPath(cam, WORLD.routes[state.route]);
      routeNodes.forEach((node) => node.setAttribute("d", d));
    }
    if (state.allOn) allPaths.forEach((path, i) => path.setAttribute("d", screenPath(cam, WORLD.routes[i])));
  }

  /* Esconde ou mostra um nome; só toca no DOM quando muda. */
  function setOff(item: Tag, off: boolean) {
    if (off === item.off) return;
    item.off = off;
    item.el.toggleAttribute("data-off", off);
  }

  /*
   * Põe o nome no ponto (âncora ax, ay em frações do próprio tamanho) e o
   * esconde se ele cair sobre o crédito, o índice, o cartão, um número ou a
   * borda. Só conta: os tamanhos vêm do measure().
   */
  function placeLabel(item: Tag, x: number, y: number, ax: number, ay: number, taken: Rect[]) {
    item.el.style.transform = `${translate(x, y)} translate(${ax * 100}%,${ay * 100}%)`;
    const { w, h } = item;
    const box = { x: x + ax * w, y: y + ay * h, w, h };
    let hide = !w || box.x < 4 || box.y < 4 || box.x + w > state.W - 4 || box.y + h > state.H - 4;
    const blocks = [...state.blocks, ...pinBoxes, ...taken, ...(state.roseBox ? [state.roseBox] : [])];
    for (let b = 0; !hide && b < blocks.length; b += 1) hide = touches(box, blocks[b]);
    setOff(item, hide);
    if (!hide) taken.push(box);
  }

  /* Escreve o selo do hotel: acima ou abaixo do ponto, com a opacidade de agora. */
  function paintBadge() {
    hotelBadge.el.style.transform = badge.below
      ? `${translate(badge.x, badge.y + BADGE_GAP)} translate(-50%,0)`
      : `${translate(badge.x, badge.y - BADGE_GAP)} translate(-50%,-100%)`;
    hotelBadge.el.style.opacity = fix(badge.seen * badge.v);
  }

  /* Perto do header, o selo do hotel passa para baixo do ponto (sai e volta esmaecendo). */
  function flipBadge(below: boolean) {
    badge.want = below;
    badge.tween?.kill();
    badge.tween = null;
    if (!pinned) {
      badge.below = below;
      badge.v = 1;
      return;
    }
    badge.tween = gsap
      .timeline({ onComplete: () => void (badge.tween = null) })
      .to(badge, { v: 0, duration: 0.14, ease: "power1.in", onUpdate: paintBadge })
      .add(() => {
        badge.below = badge.want;
        paintBadge();
      })
      .to(badge, { v: 1, duration: 0.22, ease: "power1.out", onUpdate: paintBadge });
  }

  /* Os deslocamentos dos números entre dois passos, na fração t. */
  function mixOffs(a: Offsets, b: Offsets, t: number): Offsets {
    return a.map((o, i) => [lerp(o[0], b[i][0], t), lerp(o[1], b[i][1], t)] as const);
  }

  /* Um quadro: a câmera e os números (deslocamentos e escala de um passo ao outro, na fração t). */
  function renderWith(cam: Camera, offA: Offsets, offB: Offsets, scaleA: number, scaleB: number, t: number) {
    const free = state.free;
    if (!free) return;
    state.cam = cam;
    placeWorld(cam);
    // O resumo dos caminhos só existe no último passo da cena presa.
    if (state.allOn && !(pinned && state.step === LAST)) showAllRoutes(false, false);
    paintRoutes(cam);

    const offs = mixOffs(offA, offB, t);
    const scale = lerp(scaleA, scaleB, t);
    state.lastOff = offs;
    state.lastScale = scale;
    const size = state.chip * scale;
    pinBoxes.length = 0;

    const reals = WORLD.spots.map((p) => screen(cam, p));
    const placed = reals.map((s, i) => [s[0] + offs[i][0], s[1] + offs[i][1]] as [number, number]);
    const hotel = screen(cam, WORLD.hotel);
    spread(placed, size, obstacles(hotel, WORLD.pois.map((p) => screen(cam, p)), size));
    // Fora da área livre (sob o cartão, o índice ou a borda) o número esmaece em vez de aparecer cortado.
    const seens = placed.map((q) => seenAt(q, free, size));
    const shown = placed.map((q, i) => (seens[i] > 0 ? q : null));

    WORLD.spots.forEach((_, i) => {
      const [sx, sy] = reals[i];
      const [x, y] = placed[i];
      const pin = pins[i];
      const name = names[i];
      pin.style.transform = translate(x, y);
      chips[i].style.transform = scale === 1 ? "" : `scale(${fix(scale)})`;
      const [side, push] = labelSide(i, [x, y], size, name, shown, free);
      if (name.side !== side) pin.dataset.h = name.side = side;
      if (name.push !== push) {
        name.push = push;
        name.el.style.setProperty("--il-push", push ? `${push}px` : "");
        name.el.style.setProperty("--il-wire", push ? "1" : "");
      }

      const seen = seens[i];
      const opacity = seen === 1 ? "" : fix(seen);
      pin.style.opacity = opacity;
      pin.style.visibility = seen === 0 ? "hidden" : "";
      if (seen > 0) pinBoxes.push({ x: x - size / 2 - 3, y: y - size / 2 - 3, w: size + 6, h: size + 6 });
      // O nome do lugar atual (pílula) também tira os nomes do mapa do caminho.
      if (seen > 0 && i === state.current) pinBoxes.push(nameBox(side, push, x, y, size, name.w, name.h));

      const far = seen > 0 && Math.hypot(x - sx, y - sy) > size * 0.4;
      leaders[i].style.display = far ? "" : "none";
      trues[i].style.display = far ? "" : "none";
      if (far) {
        leaders[i].style.opacity = opacity;
        trues[i].style.opacity = opacity;
        leaders[i].setAttribute("x1", fix(sx));
        leaders[i].setAttribute("y1", fix(sy));
        leaders[i].setAttribute("x2", fix(x));
        leaders[i].setAttribute("y2", fix(y));
        trues[i].setAttribute("cx", fix(sx));
        trues[i].setAttribute("cy", fix(sy));
      }
    });

    hotelRing!.setAttribute("cx", fix(hotel[0]));
    hotelRing!.setAttribute("cy", fix(hotel[1]));
    hotelDot!.setAttribute("cx", fix(hotel[0]));
    hotelDot!.setAttribute("cy", fix(hotel[1]));
    // O hotel também esmaece fora da área livre (não fica cortado na borda).
    const hotelSeen = fix(clamp(1 - Math.max(free.x - hotel[0], hotel[0] - free.x - free.w, free.y - hotel[1], hotel[1] - free.y - free.h, 0) / 24));
    hotelRing!.style.opacity = hotelSeen;
    hotelDot!.style.opacity = hotelSeen;
    badge.x = hotel[0];
    badge.y = hotel[1];
    badge.seen = Number(hotelSeen);

    // A rosa fica parada no canto; um número (ou o hotel) por cima do círculo dela a esmaece.
    const rb = state.roseBox;
    let roseBusy = false;
    if (rb) {
      const rx = rb.x + rb.w / 2;
      const ry = rb.y + rb.h / 2;
      const boxes = badge.seen > 0 ? [...pinBoxes, { x: hotel[0] - 10, y: hotel[1] - 10, w: 20, h: 20 }] : pinBoxes;
      roseBusy = boxes.some((r) => {
        const nx = Math.max(r.x, Math.min(rx, r.x + r.w));
        const ny = Math.max(r.y, Math.min(ry, r.y + r.h));
        return Math.hypot(nx - rx, ny - ry) < rb.w / 2;
      });
    }
    if (roseBusy !== rose!.hasAttribute("data-busy")) rose!.toggleAttribute("data-busy", roseBusy);

    // Perto do header, o selo passa para baixo do ponto, com 12 px de folga para não ficar trocando.
    const above = hotel[1] - BADGE_GAP - hotelBadge.h;
    const want = badge.want ? above < state.limit + 12 : above < state.limit;
    if (want !== badge.want) flipBadge(want);
    paintBadge();

    // O que os nomes do mapa não podem cobrir: o selo do hotel e os nomes já postos.
    const taken: Rect[] = [
      { x: hotel[0] - hotelBadge.w / 2, y: badge.below ? hotel[1] + BADGE_GAP : above, w: hotelBadge.w, h: hotelBadge.h },
      { x: hotel[0] - 10, y: hotel[1] - 10, w: 20, h: 20 },
    ];
    WORLD.pois.forEach((p, i) => {
      const [px, py] = screen(cam, p);
      poiDots[i].setAttribute("cx", fix(px));
      poiDots[i].setAttribute("cy", fix(py));
      // O porto: nome embaixo, sobre a água; o aeroporto: ao lado.
      if (i === 0) placeLabel(poiTags[i], px, py + 10, -0.5, 0, taken);
      else placeLabel(poiTags[i], px + 9, py, 0, -0.5, taken);
    });

    const [bx, by] = screen(cam, WORLD.bay);
    placeLabel(bayTag, bx, by, -0.5, -0.5, taken);
    const sea = screen(cam, WORLD.sea);
    // "Mar Egeu" vale para o mar inteiro: na altura dos pontos laterais, ele fica à direita deles.
    const band = state.band;
    if (band && sea[1] + seaTag.h / 2 > band.y && sea[1] - seaTag.h / 2 < band.y + band.h) {
      sea[0] = Math.max(sea[0], band.x + band.w + 8 + seaTag.w / 2);
    }
    const seaAt = besideRose(sea[0], sea[1], seaTag.w, seaTag.h, state.roseBox, state.W);
    placeLabel(seaTag, seaAt[0], seaAt[1], -0.5, -0.5, taken);

    // Nomes do mapa: os de rank 1 sempre; os outros conforme a câmera chega perto.
    const zoom = cam.z / (state.base || cam.z);
    placeOrder.forEach((i) => {
      const place = ISLAND_PLACES[i];
      const item = placeTags[i];
      const need = place.rank === 1 ? 0 : place.rank === 2 ? 1.5 : 2.4;
      const [px, py] = screen(cam, WORLD.places[i]);
      if (zoom < need) {
        setOff(item, true);
        item.el.style.transform = `${translate(px, py)} translate(-50%,-50%)`;
        return;
      }
      // Uma ilha vizinha (Kimolos) no alto da tela: o nome desce para baixo do header.
      let y = py;
      if (pinned && place.kind === "island") {
        const top = state.limit + 24 + item.h / 2;
        if (y < top && top - y < 90) y = top;
      }
      const at = place.kind === "island" ? besideRose(px, y, item.w, item.h, state.roseBox, state.W) : ([px, y] as const);
      placeLabel(item, at[0], at[1], -0.5, -0.5, taken);
    });
  }

  /* Um quadro entre os passos ka e kb, com os deslocamentos e escalas medidos para eles. */
  function render(cam: Camera, ka: number, kb: number, t: number) {
    renderWith(cam, state.offs[ka], state.offs[kb], state.scales[ka], state.scales[kb], t);
  }

  // ---- passo atual ---------------------------------------------------------

  /* Marca o número do lugar atual (-1: nenhum). */
  function markCurrent(index: number) {
    state.current = index;
    pins.forEach((pin, i) => pin.toggleAttribute("data-current", i === index));
  }

  /*
   * O índice acompanha o passo: o aria-current e, se o foco não estiver nele,
   * o Tab no número atual.
   */
  function syncIndex(step: number) {
    const inside = indexNav!.contains(document.activeElement);
    const index = spotOf(step);
    dots.forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
      if (!inside) dot.tabIndex = i === index || (index === -1 && i === 0) ? 0 : -1;
    });
    // O número atual fica no meio da faixa (celular), longe das pontas que esmaecem.
    if (index !== -1 && indexList!.scrollWidth > indexList!.clientWidth + 1) {
      const box = indexList!.getBoundingClientRect();
      const rect = dots[index].getBoundingClientRect();
      const left = indexList!.scrollLeft + (rect.left - box.left) - (box.width - rect.width) / 2;
      if (Math.abs(left - indexList!.scrollLeft) > 1) indexList!.scrollTo({ left, behavior: "smooth" });
    }
  }

  /* Apaga o caminho do lugar; com `animate`, na cena presa, esmaecendo. */
  function hideRoute(animate: boolean) {
    gsap.killTweensOf(routeNodes);
    if (animate && pinned) gsap.to(routeNodes, { opacity: 0, duration: 0.24, ease: "power2.in" });
    else routeNodes.forEach((node) => (node.style.opacity = "0"));
  }

  /* Mostra o caminho até o lugar `index`; com `animate`, na cena presa, traçado aos poucos. */
  function drawRoute(index: number, animate: boolean) {
    gsap.killTweensOf(routeNodes);
    state.route = index;
    paintRoutes(state.cam);
    routeNodes.forEach((node) => (node.style.opacity = ""));
    if (animate && pinned) {
      gsap.fromTo(routeNodes, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" });
    } else {
      routeNodes.forEach((node) => (node.style.strokeDashoffset = "0"));
    }
  }

  /* Mostra ou esconde todos os caminhos juntos (o resumo do último passo). */
  function showAllRoutes(show: boolean, animate: boolean) {
    gsap.killTweensOf(allPaths);
    state.allOn = show;
    allRoutes!.toggleAttribute("data-on", show);
    if (show) paintRoutes(state.cam);
    if (show && animate) {
      gsap.fromTo(allPaths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", stagger: 0.04 });
    } else {
      allPaths.forEach((path) => (path.style.strokeDashoffset = show ? "0" : "1"));
    }
  }

  /* No quadro final os caminhos ficam claros; o do número sob o mouse (ou com o foco) acende. */
  function highlight(index: number) {
    allRoutes!.toggleAttribute("data-hi", index !== -1);
    allPaths.forEach((path, i) => path.toggleAttribute("data-hi", i === index));
  }

  /* Troca o cartão: o antigo sai (200 ms), o novo entra (550 ms). */
  function showCard(step: number, direction: number, smooth: boolean) {
    if (step === state.card) return;
    // Um cartão atrás do outro (rolando rápido): a troca é parada, sem um vão vazio.
    const now = performance.now();
    const animate = smooth && now - lastCard > QUICK_CARD_MS;
    lastCard = now;
    const from = state.card;
    state.card = step;
    const incoming = cards[step];
    // O cartão novo entra recolhido; o que sai fica aberto até sumir (não encolhe saindo).
    open = false;
    moreButton!.setAttribute("aria-expanded", "false");
    cards.forEach((card, k) => {
      if (k !== from) card.removeAttribute("data-open");
      if (k === step) card.setAttribute("data-shown", "");
      else if (k !== from) card.removeAttribute("data-shown");
    });

    // Depois de um voo, o cartão antigo já saiu: o novo só entra.
    const fresh = from === -1 && cardGone;
    cardGone = false;
    if (fresh && animate) {
      gsap.killTweensOf(cards);
      cards.forEach((card) => card !== incoming && gsap.set(card, { autoAlpha: 0, y: 0 }));
      gsap.fromTo(incoming, { autoAlpha: 0, y: 14 * direction }, { autoAlpha: 1, y: 0, duration: 0.55, ease: "expo.out" });
      fitPanel(true);
      return;
    }
    if (!animate || from === -1) {
      gsap.killTweensOf(cards);
      gsap.set(cards, { autoAlpha: 0, y: 0 });
      gsap.set(incoming, { autoAlpha: 1 });
      if (from !== -1) cards[from].removeAttribute("data-shown");
      if (from !== -1) cards[from].removeAttribute("data-open");
      fitPanel(false);
      return;
    }

    const outgoing = cards[from];
    gsap.killTweensOf(cards);
    cards.forEach((card) => card !== outgoing && card !== incoming && gsap.set(card, { autoAlpha: 0, y: 0 }));
    gsap.to(outgoing, {
      autoAlpha: 0,
      y: -10 * direction,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => {
        // Escondido e sem deslocamento: não cria rolagem dentro do painel.
        gsap.set(outgoing, { y: 0 });
        if (state.card !== from) {
          outgoing.removeAttribute("data-shown");
          outgoing.removeAttribute("data-open");
        }
      },
    });
    gsap.fromTo(incoming, { autoAlpha: 0, y: 14 * direction }, { autoAlpha: 1, y: 0, duration: 0.55, delay: 0.12, ease: "expo.out" });
    fitPanel(true);
  }

  /* Entra no passo: o número, o índice, o cartão e os caminhos acompanham. */
  function setStep(step: number, animate: boolean) {
    if (step === state.step) return;
    const direction = step >= state.step ? 1 : -1;
    state.step = step;
    markCurrent(spotOf(step));
    syncIndex(step);
    showCard(step, direction, animate);
    const index = spotOf(step);
    if (index !== -1) {
      drawRoute(index, animate);
      showAllRoutes(false, false);
    } else {
      hideRoute(animate);
      showAllRoutes(step === LAST, animate);
    }
    if (step !== LAST) highlight(-1);
  }

  /* Um quadro da rolagem: `value` é a posição contínua na sequência de passos (0 … LAST). */
  function draw(value: number) {
    if (!state.free || !state.cams.length) return;
    // Durante o voo de um clique a câmera é dele: a rolagem anda junto, mas não desenha.
    if (fly) return;
    let k = Math.floor(value);
    let f = value - k;
    if (k >= LAST) {
      k = LAST - 1;
      f = 1;
    }
    if (k < 0) {
      k = 0;
      f = 0;
    }
    const t = f <= HOLD ? 0 : ease((f - HOLD) / (1 - HOLD));
    const step = t < 0.5 ? k : k + 1;
    if (spotOf(step) !== state.current) markCurrent(spotOf(step));
    setStep(step, true);
    const cam = flight(state.cams[k], state.cams[k + 1], t, state.free);
    // Voo interrompido: em BLEND_MS a câmera sai de onde o voo parou e encontra a da rolagem.
    if (blend) {
      const b = clamp((performance.now() - blend.t0) / BLEND_MS);
      if (b < 1) {
        const e = ease(b);
        const scroll = mixOffs(state.offs[k], state.offs[k + 1], t);
        renderWith(mixCam(blend.cam, cam, e), blend.off, scroll, blend.scale, lerp(state.scales[k], state.scales[k + 1], t), e);
        return;
      }
      blend = null;
    }
    render(cam, k, k + 1, t);
  }

  // ---- o voo do clique -----------------------------------------------------

  const onFlyWheel = () => cancelFlight();

  const onFlyKey = (event: KeyboardEvent) => {
    if (!SCROLL_KEYS.includes(event.key)) return;
    const target = event.target instanceof Element ? event.target : null;
    // Setas para os lados, Home e End no índice, e Espaço num botão são do próprio controle.
    if (target?.closest("[data-il-index]") && event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (event.key === " " && target?.closest("button, input, textarea, select, [contenteditable]")) return;
    cancelFlight();
  };

  /* Para o voo de um clique e solta as escutas dele. Devolve o voo parado (null se não havia). */
  function stopFlight(): Fly | null {
    if (!fly) return null;
    const f = fly;
    fly = null;
    f.tween?.kill();
    window.removeEventListener("wheel", onFlyWheel);
    window.removeEventListener("touchstart", onFlyWheel);
    window.removeEventListener("keydown", onFlyKey, true);
    return f;
  }

  /* Leva a "mola" do scrub até a rolagem de agora, de uma vez. */
  function syncScrub() {
    if (!trigger) return;
    ScrollTrigger.update();
    trigger.getTween()?.progress(1);
  }

  /* A pessoa rolou no meio do voo: a rolagem volta a mandar, e a câmera passa para ela em BLEND_MS. */
  function cancelFlight() {
    if (!stopFlight() || !state.cam) return;
    blend = { cam: { ...state.cam }, off: state.lastOff ?? state.offs[0], scale: state.lastScale, t0: performance.now() };
    const tick = () => {
      blendFrame = 0;
      if (!blend || fly) {
        blend = null;
        return;
      }
      draw(Math.min(proxy.u, LAST));
      blendFrame = window.requestAnimationFrame(tick);
    };
    tick();
  }

  /* Um quadro do voo: a página rola na mesma curva da câmera. */
  function flyFrame() {
    const f = fly;
    if (!f) return;
    // A página andou por outra mão (barra de rolagem, outro link): solta.
    if (Math.abs(window.scrollY - f.lastY) > 2) {
      cancelFlight();
      return;
    }
    const e = f.p.t;
    scrollNow(Math.round(f.yFrom + (f.yTo - f.yFrom) * e));
    f.lastY = window.scrollY;
    renderWith(f.path.at(e), f.offFrom, state.offs[f.step], f.scaleFrom, state.scales[f.step], e);
  }

  /* O voo chegou: a rolagem fica na parada do passo e volta a mandar. */
  function land() {
    const f = stopFlight();
    if (!f) return;
    scrollNow(f.yTo);
    syncScrub();
    // A rolagem está na parada do passo: draw() dá a câmera em que o voo chegou, e o cartão entra.
    draw(Math.min(proxy.u, LAST));
  }

  /*
   * O voo até o passo: a câmera segue o caminho de van Wijk, com duração pela
   * distância (1,2 a 2,2 s), e a página rola até a parada do passo na mesma
   * curva, quadro a quadro. O cartão antigo sai no começo; o novo entra na chegada.
   */
  function flyTo(step: number) {
    if (!trigger || !state.cam || !state.free) return;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const yTo = Math.round(clamp(trigger.start + ((step + HOLD * 0.4) / (LAST + TAIL)) * (trigger.end - trigger.start), 0, maxY));
    stopFlight();
    blend = null;
    scrollNow(window.scrollY);

    const path = zoomPath({ ...state.cam }, state.cams[step], Math.min(state.free.w, state.free.h));
    const duration = 1.2 + clamp(path.S / 2.6);
    const direction = step >= state.step ? 1 : -1;

    if (step !== state.step) {
      if (state.card >= 0) {
        const old = cards[state.card];
        const was = state.card;
        gsap.killTweensOf(old);
        gsap.to(old, {
          autoAlpha: 0,
          y: -10 * direction,
          duration: 0.2,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(old, { y: 0 });
            if (state.card !== was) {
              old.removeAttribute("data-shown");
              old.removeAttribute("data-open");
            }
          },
        });
      }
      open = false;
      moreButton!.setAttribute("aria-expanded", "false");
      cardGone = state.card >= 0 || cardGone;
      state.card = -1;
      state.step = -1;
      hideRoute(true);
      showAllRoutes(false, false);
      highlight(-1);
    }
    markCurrent(spotOf(step));
    syncIndex(step);

    const next: Fly = {
      step,
      path,
      p: { t: 0 },
      yFrom: window.scrollY,
      yTo,
      lastY: window.scrollY,
      offFrom: state.lastOff ?? state.offs[step],
      scaleFrom: state.lastScale,
      tween: null,
    };
    fly = next;
    next.tween = gsap.to(next.p, { t: 1, duration, ease: "power2.inOut", onUpdate: flyFrame, onComplete: land });
    window.addEventListener("wheel", onFlyWheel, { passive: true });
    window.addEventListener("touchstart", onFlyWheel, { passive: true });
    window.addEventListener("keydown", onFlyKey, true);
  }

  /* Um clique num número ou no índice: o voo até o passo, e o lugar anunciado. */
  function goToStep(step: number) {
    if (!trigger) return;
    flyTo(step);
    const index = spotOf(step);
    if (index !== -1) say(`${SPOTS[index].name}. ${SPOTS[index].from}`);
  }

  /* Pular: salto seco para depois da cena (a próxima seção, com o foco nela). */
  function skip() {
    stopFlight();
    blend = null;
    let next = root.nextElementSibling;
    while (next && !(next.tagName === "SECTION" && next.id)) next = next.nextElementSibling;
    const y = next ? anchorTop(next.id) : null;
    if (next && y !== null) {
      jumpTo(y);
      setHash(next.id);
      focusSection(next.id);
      return;
    }
    jumpTo(root.getBoundingClientRect().bottom + window.scrollY);
    endMark!.focus({ preventScroll: true });
  }

  // ---- o modo parado -------------------------------------------------------

  /* O modo parado mostra sempre a ilha inteira (a câmera do passo 0). */
  function drawStatic() {
    if (state.cams.length) render(state.cams[0], 0, 0, 0);
  }

  /* No modo parado, um número desenha o caminho e leva ao cartão do lugar. */
  function selectStatic(index: number) {
    state.selected = index;
    markCurrent(index);
    pins.forEach((pin, i) => pin.setAttribute("aria-pressed", String(i === index)));
    drawRoute(index, false);
    const card = cards[index + 1];
    // Sem movimento: só um esmaecer curto do caminho e do cartão (nada se move).
    // Clicando um número atrás do outro, o caminho troca parado (não pisca).
    const now = performance.now();
    if (now - lastPin > QUICK_CARD_MS) {
      gsap.fromTo(routeNodes, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", clearProps: "opacity" });
      gsap.fromTo(card, { opacity: 0.35 }, { opacity: 1, duration: 0.24, ease: "none", clearProps: "opacity" });
    }
    lastPin = now;
    scrollToY(card.getBoundingClientRect().top + window.scrollY - headerBottom() - 16);
    card.focus({ preventScroll: true });
    say(`${SPOTS[index].name}. ${SPOTS[index].from}`);
  }

  // ---- a cena presa --------------------------------------------------------

  /* O percurso da cena presa, em px; vira a altura do ::after da seção. */
  function runLength() {
    return sceneRun((LAST + TAIL) * SPOT_STEP);
  }

  /* A cena presa para 16 px abaixo do header (--il-top). */
  function setTop() {
    scene!.style.setProperty("--il-top", `${Math.round(headerBottom() + 16)}px`);
  }

  /* O percurso na seção (--il-run), descontado o vão entre as linhas dela. */
  function setRun() {
    const gap = parseFloat(getComputedStyle(root).rowGap) || 0;
    root.style.setProperty("--il-run", `${Math.max(0, runLength() - gap)}px`);
  }

  /* Monta a cena presa: mede, desenha o passo 0 e liga a rolagem ao proxy. */
  function buildPin() {
    setTop();
    setRun();
    gsap.set(cards, { autoAlpha: 0, y: 0 });
    measure();
    proxy.u = 0;
    draw(0);

    tween = gsap.to(proxy, {
      u: LAST + TAIL,
      duration: 1,
      ease: "none",
      paused: true,
      onUpdate: () => draw(Math.min(proxy.u, LAST)),
    });

    // Sticky: o trigger não mede a cena (presa, ela muda de lugar); mede o título antes dela.
    trigger = ScrollTrigger.create({
      trigger: root,
      start: () => {
        const before = scene!.previousElementSibling;
        const gap = parseFloat(getComputedStyle(root).rowGap) || 0;
        const top = before
          ? before.getBoundingClientRect().bottom + gap
          : root.getBoundingClientRect().top + (parseFloat(getComputedStyle(root).paddingTop) || 0);
        return Math.round(top + window.scrollY);
      },
      end: () => `+=${runLength()}`,
      // A mola curta: o mapa acompanha a rolagem de perto (com 0,6 s ele parecia atrasado).
      scrub: window.innerWidth <= COMPACT ? 0.25 : 0.3,
      animation: tween,
      invalidateOnRefresh: true,
      onRefreshInit: () => {
        setTop();
        setRun();
      },
      onRefresh: () => {
        if (measure()) draw(Math.min(proxy.u, LAST));
      },
    });
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }

  // ---- eventos -------------------------------------------------------------

  /* O lugar do número onde o evento aconteceu, ou -1. */
  const pinIndex = (target: EventTarget | null) => {
    const pin = target instanceof Element ? target.closest<HTMLElement>("[data-il-pin]") : null;
    return pin ? Number(pin.dataset.index) : -1;
  };

  listen(pinsBox, "click", (event) => {
    const index = pinIndex(event.target);
    if (index === -1) return;
    if (pinned) goToStep(index + 1);
    else selectStatic(index);
  });

  const lightUp = (event: Event) => {
    const index = pinIndex(event.target);
    highlight(index !== -1 && state.step === LAST ? index : -1);
  };
  listen(pinsBox, "pointerover", lightUp);
  listen(pinsBox, "focusin", lightUp);
  listen(pinsBox, "pointerleave", () => highlight(-1));
  listen(pinsBox, "focusout", () => highlight(-1));

  listen(indexList, "click", (event) => {
    const dot = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-il-dot]") : null;
    if (dot) goToStep(Number(dot.dataset.step));
  });

  // Setas, Home e End andam pelo índice; o mapa vai junto.
  listen(indexList, "keydown", (event) => {
    const dot = event.target instanceof Element ? event.target.closest("[data-il-dot]") : null;
    const at = dots.indexOf(dot as HTMLButtonElement);
    if (at === -1) return;
    const keys: Record<string, number> = { ArrowRight: Math.min(dots.length - 1, at + 1), ArrowLeft: Math.max(0, at - 1), Home: 0, End: dots.length - 1 };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    dots.forEach((item, i) => (item.tabIndex = i === next ? 0 : -1));
    dots[next].focus({ preventScroll: true });
    // Depois desta tecla: a rolagem suave para em qualquer tecla.
    window.requestAnimationFrame(() => goToStep(next + 1));
  });

  listen(indexNav, "focusout", (event) => {
    if (!indexNav.contains(event.relatedTarget as Node | null)) syncIndex(state.step);
  });

  listen(skipButton, "click", skip);

  // No celular: "Detalhes" abre e recolhe o cartão; um toque na faixa recolhida também abre.
  listen(moreButton, "click", () => setOpen(!open));
  listen(cardsBox, "click", () => {
    if (!open) setOpen(true);
  });

  // ---- início --------------------------------------------------------------

  if (pinned) {
    buildPin();
  } else {
    state.step = -1;
    hideRoute(false);
    showAllRoutes(false, false);
    markCurrent(-1);
    if (measure()) drawStatic();
    // Sem cena presa, o mapa segue o tamanho do palco.
    const observer = new ResizeObserver(() => {
      if (staticFrame) return;
      staticFrame = window.requestAnimationFrame(() => {
        staticFrame = 0;
        if (measure()) drawStatic();
      });
    });
    observer.observe(stage);
    cleanups.push(() => observer.disconnect());
  }

  /*
   * O mapa tem 3600 px: o mar de fora (a tela pequena) sai das duas versões
   * (clara e escura) fora da rolagem. Não durante a tela de carregamento: o
   * buildPad decodifica o mapa na thread principal e a tela congelava. Ele
   * espera a tela sair, a seção chegar perto e um momento ocioso, um mapa por
   * vez: o do tema atual primeiro. Os mapas são lazy; o do outro tema
   * (display: none) só começa a baixar quando chega a vez dele. Na TV, não.
   */
  if (!document.documentElement.hasAttribute("data-tv")) {
    let cancelIdle = () => {};
    let stopNear = () => {};
    let stopped = false;
    const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const current = (img: HTMLImageElement) => Number(img.dataset.ilImg === theme);
    const queue = [...images].sort((a, b) => current(b) - current(a));
    const nextPad = () => {
      const img = queue.shift();
      if (!img || stopped) return;
      const pad = pads.find((canvas) => canvas.dataset.ilPad === img.dataset.ilImg);
      img.loading = "eager";
      img
        .decode()
        .then(() => {
          if (stopped) return;
          cancelIdle = idle(() => {
            if (stopped) return;
            if (pad && img.naturalWidth) {
              buildPad(pad, img);
              if (state.cam && state.free) placeWorld(state.cam);
            }
            nextPad();
          });
        })
        .catch(nextPad);
    };
    const stopWaiting = afterLoader(() => {
      stopNear = whenNear(root, () => {
        cancelIdle = idle(nextPad);
      });
    });
    cleanups.push(() => {
      stopped = true;
      stopWaiting();
      stopNear();
      cancelIdle();
    });
  }

  return () => {
    stopFlight();
    blend = null;
    window.clearTimeout(settleTimer);
    window.cancelAnimationFrame(blendFrame);
    window.cancelAnimationFrame(staticFrame);
    cleanups.forEach((cleanup) => cleanup());
    badge.tween?.kill();
    trigger?.kill(true);
    tween?.kill();
    gsap.killTweensOf([...cards, ...routeNodes, ...allPaths, cardsBox]);
    cardsBox.style.removeProperty("height");
    root.style.removeProperty("--il-run");
    root.removeAttribute("data-narrow");
    root.removeAttribute("data-fit");
    root.removeAttribute("data-fold");
    indexNav.removeAttribute("data-compact");
    indexList.removeAttribute("data-overflow");
    dots.forEach((dot) => dot.removeAttribute("aria-current"));
    gsap.set(cards, { clearProps: "opacity,visibility,transform" });
    cards.forEach((card) => {
      card.removeAttribute("data-shown");
      card.removeAttribute("data-open");
    });
    if (pinned) ScrollTrigger.refresh();
  };
}
