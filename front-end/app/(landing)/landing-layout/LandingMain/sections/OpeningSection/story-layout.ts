import { headerBottom as measureHeader } from "@/app/_shared/lib/header-bottom";
import { clamp, lerp } from "@/app/_shared/lib/scroll-frame";

/*
 * O estado da cena, que a linha do tempo anima e o render lê a cada quadro.
 * Quase tudo vai de 0 a 1: `hero` é a foto do hotel grande, `ring` a entrada
 * da roda, `tilt` a roda deitando (de frente a em perspectiva), `mini` a roda
 * encolhendo para o alto, `gone` a roda sumindo no fim e `open[i]` o lugar i
 * aberto. `side` leva a roda pequena para a direita (0) ou a esquerda (1), e
 * `angle` é o giro, em graus.
 */
export type StoryState = {
  hero: number;
  ring: number;
  angle: number;
  tilt: number;
  mini: number;
  gone: number;
  side: number;
  open: number[];
};

/* Um retângulo marcado pelo centro (x, y), em px do palco. */
export type Box = { x: number; y: number; w: number; h: number };

/*
 * As medidas da tela que a cena usa, refeitas a cada refresh. Tudo em px do
 * palco, já multiplicado por `unit`.
 */
export type StoryFrame = {
  compact: boolean;
  stacked: boolean;
  width: number;
  height: number;
  unit: number;
  count: number;
  fragW: number;
  fragH: number;
  cx: number;
  cy: number;
  radius: number;
  radiusX: number;
  orbit: number;
  miniLeft: number;
  miniRight: number;
  miniY: number;
  hero: Box;
  place: Box[];
  text: { top: number; bottom: number; width: number; near: number; far: number };
};

/*
 * Onde uma foto da roda está num quadro: a caixa, os giros (`rot` no plano,
 * `ry` em volta do eixo vertical), a perspectiva, a opacidade e a camada
 * (`z`, o z-index).
 */
type Pose = Box & {
  rot: number;
  ry: number;
  perspective: number;
  opacity: number;
  z: number;
};

/*
 * O que measureStory lê da página: o palco, o texto inicial (onde a foto do
 * hotel se encaixa no celular) e a caixa das frases.
 */
type MeasureInput = {
  stage: HTMLElement;
  heroText: HTMLElement;
  messages: HTMLElement;
  count: number;
};

/*
 * Abaixo de COMPACT_WIDTH é o celular: a roda fica embaixo das frases e a
 * foto do hotel entra no meio do texto. Abaixo de STACKED_WIDTH, a foto do
 * lugar fica em cima e o texto embaixo (stackedPlaces).
 */
export const COMPACT_WIDTH = 700;
const STACKED_WIDTH = 900;

/*
 * Fora do celular, numa tela mais larga que DESIGN_WIDTH, tudo cresce na
 * mesma proporção (`unit`), até MAX_UNIT vezes.
 */
const DESIGN_WIDTH = 1440;
const MAX_UNIT = 1.78;

/* Altura sobre largura das fotos: a do hotel, as da roda e a do lugar aberto. */
const HERO_RATIO = 0.7;
const FRAGMENT_RATIO = 0.78;
const PLACE_RATIO = 0.72;

/* O espaço que fica livre para o fio de luz (à esquerda) e para a cápsula (embaixo). */
const ASIDE_ROOM = 40;
const CAPSULE_ROOM = 96;

/* A altura mínima da faixa da roda pequena quando a foto fica em cima do texto. */
const MINI_ROW_COMPACT = 64;

/* Graus para radianos. */
const DEG = Math.PI / 180;

/*
 * A roda pequena que fica no alto enquanto um lugar está aberto. A altura
 * dela não é mais uma faixa fixa: sai do miniReach, que mede quanto as fotos
 * da frente e as de trás passam do centro com a perspectiva (RING_DEPTH).
 * MINI_GAP é a folga até a foto do lugar (6% da tela, nunca menos de 32 px)
 * e MINI_SAFETY cobre o arredondamento da sombra e da borda.
 */
const RING_DEPTH = 1900;
const MINI_SCALE = 0.15;
const MINI_TOP = 16;
const MINI_GAP = 0.06;
const MINI_GAP_MIN = 32;
const MINI_SAFETY = 1.08;

/*
 * A foto do hotel no celular: HERO_GAP é a folga em cima e embaixo dela, e
 * HERO_FLOOR a altura mínima dela com o texto inteiro. O texto ganha da foto:
 * ela encolhe até o piso, e só abaixo dele o texto encurta (data-tight).
 */
const HERO_GAP = 16;
export const HERO_FLOOR = 100;

/*
 * A altura da foto do hotel no espaço `room` (px), até `maxHeight`; null se
 * nem o piso cabe e o texto precisa encurtar.
 */
export function heroImageHeight(room: number, maxHeight: number): number | null {
  if (room < HERO_FLOOR) return null;
  return Math.min(room, maxHeight);
}

/* O tamanho da roda pequena quando a foto fica em cima do texto (MINI_SCALE nos outros casos). */
const STACKED_MINI = 0.3;

/* O começo da cena: a foto do hotel grande e a roda ainda vazia. */
export function createState(count: number): StoryState {
  return {
    hero: 1,
    ring: 0,
    angle: -90,
    tilt: 0,
    mini: 0,
    gone: 0,
    side: 0,
    open: Array.from({ length: count }, () => 0),
  };
}

/* Os lugares se alternam: nos de índice ímpar, a foto fica à esquerda. */
export function photoOnLeft(index: number): boolean {
  return index % 2 === 1;
}

/*
 * No celular, a foto do hotel entra num espaço vazio no meio do texto inicial
 * ([data-hero-slot]). A foto encolhe primeiro; se nem o piso (HERO_FLOOR)
 * cabe, o texto encurta em níveis (data-tight). Devolve o topo e a altura da
 * foto, em px do palco.
 */
function placeCompactHero(
  heroText: HTMLElement,
  stageTop: number,
  maxWidth: number,
  height: number,
): { top: number; height: number } {
  const slot = heroText.querySelector<HTMLElement>("[data-hero-slot]");
  if (!slot) return { top: 0, height: 0 };

  const fit = () => {
    slot.style.height = "0px";
    const slotTop = slot.getBoundingClientRect().top - stageTop;
    const rest = heroText.getBoundingClientRect().bottom - stageTop - slotTop;
    return height - CAPSULE_ROOM - slotTop - rest - HERO_GAP * 2;
  };

  const maxHeight = maxWidth * HERO_RATIO;
  delete heroText.dataset.tight;
  let room = fit();
  let fitted = heroImageHeight(room, maxHeight);
  for (const level of ["lead", "discover"]) {
    if (fitted !== null) break;
    heroText.dataset.tight = level;
    room = fit();
    fitted = heroImageHeight(room, maxHeight);
  }

  const imageH = fitted ?? clamp(room, 70, maxHeight);
  slot.style.height = `${imageH + HERO_GAP * 2}px`;
  const top = slot.getBoundingClientRect().top - stageTop + HERO_GAP;
  return { top, height: imageH };
}

/* Desfaz o que placeCompactHero escreveu: fora do celular e ao desmontar a cena. */
export function clearCompactHero(heroText: HTMLElement): void {
  const slot = heroText.querySelector<HTMLElement>("[data-hero-slot]");
  if (slot) slot.style.height = "";
  delete heroText.dataset.tight;
}

/*
 * Com a foto em cima do texto, todos os lugares usam a mesma faixa no alto, o
 * texto vem logo abaixo dela e a roda pequena fica centralizada acima.
 */
function stackedPlaces(
  width: number,
  height: number,
  gutter: number,
  headerBottom: number,
  count: number,
  orbit: number,
  fragH: number,
): Pick<StoryFrame, "miniLeft" | "miniRight" | "miniY" | "place" | "text"> {
  const reach = (orbit * 0.25 + fragH * 0.75) * STACKED_MINI;
  const row = Math.max(MINI_ROW_COMPACT, reach * 2 + 24);
  /*
   * A roda pequena fica na fileira entre o header e a foto (row). Antes ela
   * ficava no alto da tela, embaixo do header: quando ele voltava, as fotos
   * apareciam cortadas atrás da pílula.
   */
  const bandTop = headerBottom + 12 + row;
  const miniY = headerBottom + 6 + row / 2;
  const band = clamp(height * 0.3, 130, 280);
  const box = { x: width / 2, y: bandTop + band / 2, w: width - gutter * 2, h: band };

  return {
    miniLeft: width / 2,
    miniRight: width / 2,
    miniY,
    place: Array.from({ length: count }, () => box),
    text: {
      top: bandTop + band + 20,
      bottom: CAPSULE_ROOM,
      width: width - gutter * 2,
      near: gutter,
      far: gutter,
    },
  };
}

/*
 * Quanto a roda pequena passa do centro para cima (fotos de trás, que a
 * perspectiva aproxima) e para baixo (fotos da frente, que ela aumenta).
 * Com isso a roda cabe entre o header e a foto do lugar em qualquer tela,
 * em vez de uma faixa fixa que sobrava no monitor largo e faltava no baixo.
 */
function miniReach(orbit: number, fragH: number): { up: number; down: number } {
  const edge = (near: number) =>
    (0.2 * orbit * near + (fragH * near * 1.05) / 2) * MINI_SCALE * MINI_SAFETY;

  return {
    up: edge(RING_DEPTH / (RING_DEPTH + orbit)),
    down: edge(RING_DEPTH / (RING_DEPTH - orbit)),
  };
}

/*
 * Mede a tela e decide onde fica cada coisa da cena. Além de devolver as
 * medidas, escreve --message-width nas frases, para o texto caber dentro da
 * roda.
 */
export function measureStory({
  stage,
  heroText,
  messages,
  count,
}: MeasureInput): StoryFrame {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const compact = width < COMPACT_WIDTH;
  const unit = compact ? 1 : clamp(width / DESIGN_WIDTH, 1, MAX_UNIT);
  const gutter = parseFloat(getComputedStyle(stage).paddingLeft) || 20;
  const headerBottom = measureHeader();
  const stageTop = stage.getBoundingClientRect().top;

  if (compact) {
    const messagesBottom = messages.getBoundingClientRect().bottom - stageTop;
    const top = messagesBottom + 12;
    const avail = Math.max(160, height - top - CAPSULE_ROOM);
    const radius = Math.max(44, Math.min(width * 0.34, avail / 2 - 40));
    const fragW = Math.min(112, width * 0.25, avail * 0.3, ((2 * Math.PI * radius) / count) * 0.78);

    const { top: heroTop, height: heroH } = placeCompactHero(heroText, stageTop, width - gutter * 2, height);

    return {
      compact,
      stacked: true,
      width,
      height,
      unit,
      count,
      fragW,
      fragH: fragW * FRAGMENT_RATIO,
      cx: width / 2,
      cy: top + avail / 2,
      radius,
      radiusX: radius,
      orbit: Math.min(width * 0.36, radius * 1.25),
      hero: { x: width / 2, y: heroTop + heroH / 2, w: heroH / HERO_RATIO, h: heroH },
      ...stackedPlaces(
        width,
        height,
        gutter,
        headerBottom,
        count,
        Math.min(width * 0.36, radius * 1.25),
        fragW * FRAGMENT_RATIO,
      ),
    };
  }

  clearCompactHero(heroText);

  const virtualW = width / unit;
  const virtualH = height / unit;
  const ringTop = headerBottom / unit + 24;
  const ringBottom = virtualH - 40;
  const ringMiddle = (ringTop + ringBottom) / 2;
  const fullRadius = Math.min(virtualW, virtualH) * 0.34;
  const fragW = Math.max(
    110,
    Math.min(220, virtualW * 0.15, virtualH * 0.22, ((2 * Math.PI * fullRadius) / count) * 0.8),
  );
  const radius = Math.min(fullRadius, (ringBottom - ringTop) / 2 - (fragW * FRAGMENT_RATIO) / 2 - 8);
  const radiusX = Math.max(radius, Math.min(virtualW * 0.33, radius * 1.7, 600));
  const innerWidth = Math.max(240, 2 * radiusX - fragW * 1.3 - 96) * unit;
  messages.style.setProperty("--message-width", `${innerWidth.toFixed(0)}px`);

  const textWidth = clamp(virtualW * 0.34, 360, 600);
  const gap = clamp(virtualW * 0.045, 44, 96);
  const free = virtualW - (gutter / unit) * 2 - ASIDE_ROOM - textWidth - gap;
  const textTop = headerBottom / unit + 32;
  const textBottom = 48;
  const orbit = Math.min(virtualW * 0.32, 480);
  const reach = miniReach(orbit, fragW * FRAGMENT_RATIO);
  const ringGap = Math.max(MINI_GAP_MIN, virtualH * MINI_GAP);
  const photoTop = headerBottom / unit + MINI_TOP + reach.up + reach.down + ringGap;
  const photoBottom = virtualH - textBottom;
  const placeH = Math.min(photoBottom - photoTop, free * PLACE_RATIO);
  const placeW = Math.min(free, placeH / PLACE_RATIO);
  const spare = (free - placeW) / 2;
  const leftEdge = gutter / unit + ASIDE_ROOM + spare;
  const rightEdge = virtualW - gutter / unit - spare;
  const placeY = (photoTop + photoBottom) / 2;
  const placeTop = placeY - placeH / 2;
  const ringFree = placeTop - headerBottom / unit - reach.up - reach.down;
  const miniY = placeTop - Math.max(ringGap, ringFree / 2) - reach.down;

  const place = Array.from({ length: count }, (_, index): Box => ({
    x: (photoOnLeft(index) ? leftEdge + placeW / 2 : rightEdge - placeW / 2) * unit,
    y: placeY * unit,
    w: placeW * unit,
    h: placeH * unit,
  }));

  const heroW = Math.min(width * 0.46, (height - headerBottom - 120) / HERO_RATIO);

  const stacked = width < STACKED_WIDTH;

  return {
    compact,
    stacked,
    width,
    height,
    unit,
    count,
    fragW: fragW * unit,
    fragH: fragW * FRAGMENT_RATIO * unit,
    cx: width / 2,
    cy: ringMiddle * unit,
    radius: radius * unit,
    radiusX: radiusX * unit,
    orbit: orbit * unit,
    miniLeft: (leftEdge + 100) * unit,
    miniRight: (rightEdge - 100) * unit,
    miniY: miniY * unit,
    hero: {
      x: width - gutter - heroW / 2,
      y: Math.max(headerBottom + (heroW * HERO_RATIO) / 2 + 16, height * 0.52),
      w: heroW,
      h: heroW * HERO_RATIO,
    },
    place,
    text: {
      top: textTop * unit,
      bottom: textBottom * unit,
      width: textWidth * unit,
      near: (gutter / unit + ASIDE_ROOM + spare) * unit,
      far: (gutter / unit + spare) * unit,
    },
    ...(stacked
      ? stackedPlaces(
          width,
          height,
          gutter,
          headerBottom,
          count,
          orbit * unit,
          fragW * FRAGMENT_RATIO * unit,
        )
      : {}),
  };
}

/*
 * Onde a foto fica só pela roda: o giro, a roda deitando, a entrada (cada
 * foto chega de mais longe e girada, uma depois da outra) e o encolhimento
 * para a roda pequena.
 */
function ringPose(index: number, frame: StoryFrame, state: StoryState): Pose {
  const step = 360 / frame.count;
  const angle = (state.angle + index * step) * DEG;
  const tilt = state.tilt;
  const radius = lerp(frame.radius, frame.orbit, tilt);
  const x = lerp(frame.radiusX, frame.orbit, tilt) * Math.cos(angle);
  const z = -radius * Math.sin(angle) * tilt;
  const y = lerp(frame.radius * Math.sin(angle), 0, tilt) - tilt * 0.2 * radius * Math.sin(angle);
  const depth = (frame.compact ? 900 : RING_DEPTH) * frame.unit;
  const near = depth / (depth - z);
  const miniScale = lerp(1, frame.stacked ? STACKED_MINI : MINI_SCALE, state.mini);
  const miniX = lerp(frame.miniRight, frame.miniLeft, state.side);
  const cx = lerp(frame.cx, miniX, state.mini);
  const cy = lerp(frame.cy, frame.miniY, state.mini);
  const enter = index === 0 ? 1 : clamp(state.ring * 1.25 - (index - 1) * 0.045);
  const spread = lerp(2.4, 1, enter);
  const ry = (state.angle + index * step + 90) * tilt;
  const front = Math.cos(ry * DEG);
  const scale = near * lerp(1, 1.05, tilt) * miniScale;

  return {
    x: cx + x * near * spread * miniScale,
    y: cy + y * near * spread * miniScale,
    w: frame.fragW * scale,
    h: frame.fragH * scale,
    rot: lerp(index % 2 ? 7 : -7, 0, tilt) + (1 - enter) * 40,
    ry,
    perspective: depth * miniScale,
    opacity: enter * (front < 0 ? lerp(1, 0.45, tilt) : 1) * (1 - state.gone),
    z: (state.mini > 0.5 ? 61 : 10) + Math.round((z / Math.max(1, frame.orbit) + 1) * 4),
  };
}

/*
 * Mistura duas poses. A camada (z) não se mistura: passa para a de destino
 * assim que a mistura começa.
 */
function blend(from: Pose, to: Pose, amount: number): Pose {
  return {
    x: lerp(from.x, to.x, amount),
    y: lerp(from.y, to.y, amount),
    w: lerp(from.w, to.w, amount),
    h: lerp(from.h, to.h, amount),
    rot: lerp(from.rot, to.rot, amount),
    ry: lerp(from.ry, to.ry, amount),
    perspective: lerp(from.perspective, to.perspective, amount),
    opacity: lerp(from.opacity, to.opacity, amount),
    z: amount > 0.02 ? to.z : from.z,
  };
}

/*
 * A pose final da foto: a da roda, puxada para a caixa da foto do hotel (a
 * foto 0) ou para a caixa do lugar aberto. `order` é a posição do lugar na
 * ordem em que os lugares abriram: o aberto por último fica por cima.
 */
export function fragmentPose(
  index: number,
  frame: StoryFrame,
  state: StoryState,
  order: number,
): Pose {
  let pose = ringPose(index, frame, state);

  const grow = (amount: number, box: Box, z: number) => {
    const ry = Math.round(pose.ry / 360) * 360;
    pose = blend(pose, { ...box, rot: 0, ry, perspective: 1300 * frame.unit, opacity: 1, z }, amount);
  };

  if (index === 0 && state.hero > 0) grow(state.hero, frame.hero, 5);
  if (state.open[index] > 0) {
    grow(state.open[index], frame.place[index], 40 + order);
    pose.opacity = 1;
  }

  return pose;
}

/* Escreve a pose no estilo da foto. Quase transparente, ela some de vez (visibility) e o resto não é escrito. */
export function applyPose(element: HTMLElement, pose: Pose): void {
  if (pose.opacity < 0.01) {
    element.style.visibility = "hidden";
    return;
  }

  element.style.visibility = "visible";
  element.style.width = `${pose.w.toFixed(1)}px`;
  element.style.height = `${pose.h.toFixed(1)}px`;
  element.style.transform = `translate3d(${(pose.x - pose.w / 2).toFixed(1)}px, ${(pose.y - pose.h / 2).toFixed(1)}px, 0) perspective(${pose.perspective.toFixed(0)}px) rotateY(${pose.ry.toFixed(2)}deg) rotate(${pose.rot.toFixed(2)}deg)`;
  element.style.zIndex = String(pose.z);
  element.style.opacity = pose.opacity.toFixed(3);
}
