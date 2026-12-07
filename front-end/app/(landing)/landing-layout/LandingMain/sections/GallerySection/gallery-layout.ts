import { clamp, ease, lerp, range } from "@/app/_shared/lib/scroll-frame";

/*
 * A matemática da Galeria (a pilha de cópias), sem DOM: quem chama mede a
 * tela e escreve os estilos. Assim cada pose pode ser testada sozinha.
 */

/* O desvio fixo de uma foto (ver jitterFor): o mesmo na pilha, na mesa e na grade. */
export type PrintJitter = {
  /* Rotação na pilha (±1,5° a 3°, alternando o lado). */
  rot: number;
  /* Rotação quando chega ao topo: quase reta. */
  top: number;
  /* Desvio na pilha, de -1 a 1 (vezes o jitter da tela). */
  ox: number;
  oy: number;
  /* Rotação e desvio na mesa espalhada. */
  sr: number;
  sx: number;
  sy: number;
};

/* Uma caixa em px, a partir do canto do palco. */
export type Rect = { x: number; y: number; w: number; h: number };

/* O lugar de uma cópia na mesa aberta: canto, escala e rotação. */
export type Cell = { x: number; y: number; s: number; r: number };

/* As medidas da cena, feitas pelo componente a cada refresh. */
export type SceneGeometry = {
  /* Largura e altura da cópia na pilha. */
  pw: number;
  ph: number;
  /* Canto da cópia de cima da pilha. */
  px: number;
  py: number;
  /* Quanto cada cópia escapa do monte. */
  jit: number;
  /* Quanto a cópia empurrada anda para a direita até sair da tela. */
  out: number;
  cells: readonly Cell[];
};

/* Uma cópia num quadro: canto (x, y), rotação, escala e opacidade. */
export type PrintPose = {
  x: number;
  y: number;
  r: number;
  s: number;
  o: number;
  /*
   * A sombra da mão que levanta a cópia: só na pilha. Ela não tem camada
   * própria, então mudar a opacidade dela redesenha a cópia inteira; na
   * abertura da mesa isso seria 30 cópias redesenhadas por quadro.
   */
  lift: number;
  /* A cópia aceita clique (está no topo da pilha ou na mesa aberta). */
  live: boolean;
};

/* As unidades da linha do tempo da cena (ver sceneTimeline). */
type SceneTimeline = {
  lead: number;
  last: number;
  spreadAt: number;
  spread: number;
  hold: number;
  total: number;
};

/* A legenda de uma cópia: a opacidade e o deslocamento vertical, em px. */
type CaptionPose = { alpha: number; dy: number };

/* Altura / largura de uma cópia: borda de papel de 1,6 % e foto 3:2 (ver o SCSS). */
export const PRINT_ASPECT = 0.032 + (0.968 * 2) / 3;

/* Na abertura da mesa as cópias saem em cascata: a última começa em K / (1 + K). */
const CASCADE = 0.55;

/*
 * A cópia que volta para a mesa já está opaca neste ponto do caminho. Se a
 * opacidade subisse junto com o caminho todo, várias cópias meio
 * transparentes se cruzariam, uma por cima da outra (o efeito de fantasma).
 */
const OPAQUE_AT = 0.3;

/* Pseudoacaso fixo por foto: a mesa sai igual a cada visita. */
export function seeded(index: number, salt: number): number {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* O mesmo pseudoacaso, de -1 a 1. */
function signed(index: number, salt: number): number {
  return seeded(index, salt) * 2 - 1;
}

/*
 * O desvio de cada foto, sempre o mesmo: na pilha as cópias tombam para
 * lados alternados, e cada campo usa o seu sal para não andarem juntos.
 */
export function jitterFor(index: number): PrintJitter {
  const side = index % 2 === 0 ? -1 : 1;
  return {
    rot: side * (1.5 + 1.5 * seeded(index, 1)),
    top: signed(index, 2) * 0.5,
    ox: signed(index, 3),
    oy: signed(index, 4),
    sr: signed(index, 5) * 1.6,
    sx: signed(index, 6),
    sy: signed(index, 7),
  };
}

/* A curva do empurrão: começa devagar, acelera e chega devagar (quadrática). */
function inOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/* Uma linha inteira vazia no fim quer dizer colunas demais. */
function emptyLastRow(cols: number, rows: number, count: number): boolean {
  return cols * rows - count >= cols;
}

/*
 * A linha do tempo da cena, em unidades: uma por cópia empurrada, depois a
 * mesa se abre (spread) e fica um tempo parada (hold) antes de a seção sair.
 * A abertura leva 8 unidades: com 4, as cópias cruzavam a tela inteira em
 * poucos quadros e a mesa piscava quando a rolagem ia e voltava.
 */
export function sceneTimeline(count: number): SceneTimeline {
  const last = count - 1;
  const lead = 0.4;
  const spreadAt = lead + last + 0.25;
  const spread = 8;
  const hold = 1.6;
  return { lead, last, spreadAt, spread, hold, total: spreadAt + spread + hold };
}

/*
 * A prova de contato: colunas × linhas que deixam a cópia maior dentro da
 * área. A última linha, incompleta, fica centrada. Cada cópia ganha um leve
 * desvio e uma rotação pequena (mesa, não planilha).
 */
export function planSheet(
  area: Rect,
  printWidth: number,
  stageWidth: number,
  jitter: readonly PrintJitter[],
): Cell[] {
  const count = jitter.length;
  const gap = Math.round(Math.max(12, Math.min(32, stageWidth * 0.0125)));
  let best = { cols: 3, rows: Math.ceil(count / 3), cw: 0 };
  let found = false;

  for (let cols = 3; cols <= 10; cols += 1) {
    const rows = Math.ceil(count / cols);
    if (emptyLastRow(cols, rows, count)) continue;
    const byWidth = (area.w - gap * (cols - 1)) / cols;
    const byHeight = ((area.h - gap * (rows - 1)) / rows) / PRINT_ASPECT;
    const cw = Math.min(byWidth, byHeight);
    if (!found || cw > best.cw + 0.5) best = { cols, rows, cw };
    found = true;
  }

  const cw = Math.max(20, best.cw);
  const ch = cw * PRINT_ASPECT;
  const totalHeight = best.rows * ch + gap * (best.rows - 1);
  const y0 = area.y + (area.h - totalHeight) / 2;

  return jitter.map((item, index) => {
    const row = Math.floor(index / best.cols);
    const col = index % best.cols;
    const inRow = row === best.rows - 1 ? count - row * best.cols : best.cols;
    const rowWidth = inRow * cw + gap * (inRow - 1);
    const x0 = area.x + (area.w - rowWidth) / 2;
    const cx = x0 + col * (cw + gap) + cw / 2 + item.sx * gap * 0.3;
    const cy = y0 + row * (ch + gap) + ch / 2 + item.sy * gap * 0.3;
    return {
      x: cx - printWidth / 2,
      y: cy - (printWidth * PRINT_ASPECT) / 2,
      s: cw / printWidth,
      r: item.sr,
    };
  });
}

/*
 * Onde a cópia `index` está quando a rolagem marca `step` (quantas cópias
 * já foram empurradas) e `spread` (0 = pilha, 1 = mesa aberta). Cada passo
 * tem um repouso nas pontas: se a rolagem parar ali, a pilha está assentada
 * (nada fica a meio caminho).
 */
export function scenePose(
  index: number,
  step: number,
  spread: number,
  geo: SceneGeometry,
  jitter: readonly PrintJitter[],
): PrintPose {
  const last = jitter.length - 1;
  const item = jitter[index];
  const depth = index - step;
  const settle = ease(1 - clamp(depth));
  let x = geo.px + item.ox * geo.jit * (1 - 0.8 * settle);
  let y = geo.py + item.oy * geo.jit * (1 - 0.8 * settle);
  let r = lerp(item.rot, item.top, settle);
  let s = 1;
  let o = 1 - range(depth, 3, 4);
  let lift = 0;

  const push = index < last ? range(step - index, 0.12, 0.88) : 0;
  if (push > 0) {
    const eased = inOut(push);
    x += eased * geo.out;
    y -= Math.sin(push * Math.PI) * geo.ph * 0.035;
    r += eased * 7;
    s = 1 + 0.03 * ease(range(push, 0, 0.3));
    lift = range(push, 0, 0.2);
    o *= 1 - range(push, 0.55, 1);
  }

  if (spread > 0) {
    const k = ease(clamp(spread * (1 + CASCADE) - (CASCADE * index) / Math.max(1, last)));
    const cell = geo.cells[index];
    x = lerp(x, cell.x, k);
    y = lerp(y, cell.y, k);
    r = lerp(r, cell.r, k);
    s = lerp(s, cell.s, k);
    o = lerp(o, 1, range(k, 0, OPAQUE_AT));
    lift = 0;
  }

  const live = spread >= 0.985 || (spread < 0.02 && o > 0.9 && depth > -0.3 && depth < 0.7);
  return { x, y, r, s, o, lift, live };
}

/*
 * A legenda da cópia `index`: entra subindo quando a de cima sai, e sai
 * subindo quando a própria cópia é empurrada. Some toda quando a mesa abre.
 */
export function captionPose(index: number, step: number, spread: number, count: number): CaptionPose {
  const last = count - 1;
  const fade = 1 - range(spread, 0, 0.12);
  const pushIn = index > 0 ? range(step - (index - 1), 0.12, 0.88) : 1;
  const pushOut = index < last ? range(step - index, 0.12, 0.88) : 0;
  const alphaIn = index > 0 ? range(pushIn, 0.38, 0.85) : 1;
  const alphaOut = 1 - range(pushOut, 0.05, 0.42);
  return {
    alpha: alphaIn * alphaOut * fade,
    dy: (1 - alphaIn) * 14 - (1 - alphaOut) * 10,
  };
}

/* No celular a pilha gira: a cópia `index` está `deckDepth` abaixo da de cima. */
export function deckDepth(index: number, current: number, count: number): number {
  return (index - current + count) % count;
}
