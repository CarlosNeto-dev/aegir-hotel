import { clamp } from "@/app/_shared/lib/scroll-frame";
import type { Free } from "./island-camera";
import type { Point } from "./island-map";

/*
 * Onde ficam os números e os nomes no mapa, sem DOM: tudo em px de tela, a
 * partir de medidas que o componente faz uma vez por tamanho de tela.
 */

/* Uma área redonda que os números não podem cobrir: centro e raio, em px. */
export type Circle = { x: number; y: number; r: number };

/* Uma caixa em px, a partir do canto do palco. */
export type Rect = { x: number; y: number; w: number; h: number };

/* O lado do número onde o nome fica: start à direita, end à esquerda. */
export type Side = "start" | "end" | "top" | "bottom";

/* O botão de um número nunca é menor que 44 px (alvo de toque). */
const TARGET = 44;

/* A direção de cada lado, para fora do número. */
const SIDES: Record<Side, Point> = { start: [1, 0], end: [-1, 0], top: [0, -1], bottom: [0, 1] };

/* Os afastamentos que labelSide tenta, em degraus de 8 px até 64. */
const PUSHES = [0, 8, 16, 24, 32, 40, 48, 56, 64];

/* O que os números não podem cobrir: o hotel (ponto e selo), o porto e o aeroporto. */
export function obstacles(hotel: Point, pois: readonly Point[], size: number): Circle[] {
  return [
    { x: hotel[0], y: hotel[1], r: size / 2 + 11 },
    { x: hotel[0] - 14, y: hotel[1] - 26, r: size / 2 + 12 },
    { x: hotel[0] + 14, y: hotel[1] - 26, r: size / 2 + 12 },
    ...pois.map(([x, y]) => ({ x, y, r: size / 2 + 5 })),
  ];
}

/* Empurra o ponto para fora de cada círculo. */
function pushOut(point: [number, number], fixed: readonly Circle[]): void {
  for (const block of fixed) {
    let dx = point[0] - block.x;
    let dy = point[1] - block.y;
    let distance = Math.hypot(dx, dy);
    if (distance >= block.r) continue;
    if (distance < 0.01) {
      dx = 0.4;
      dy = 1;
      distance = Math.hypot(dx, dy);
    }
    point[0] += (dx / distance) * (block.r - distance);
    point[1] += (dy / distance) * (block.r - distance);
  }
}

/* Afasta dois pontos até `gap` px, metade para cada lado. Devolve o empurrão. */
function separate(a: [number, number], b: [number, number], gap: number, seed: number, extra = 0): number {
  let dx = b[0] - a[0];
  let dy = b[1] - a[1];
  let distance = Math.hypot(dx, dy);
  if (distance >= gap) return 0;
  if (distance < 0.01) {
    dx = Math.cos(seed);
    dy = Math.sin(seed);
    distance = 1;
  }
  const push = (gap - distance) / 2 + extra;
  a[0] -= (dx / distance) * push;
  a[1] -= (dy / distance) * push;
  b[0] += (dx / distance) * push;
  b[1] += (dy / distance) * push;
  return push;
}

/*
 * As paradas: separa os números que se tocariam nessa câmera. Cada um é
 * puxado de volta para o lugar real (um fio fino liga os dois). Entre
 * centros fica pelo menos o botão de 44 px e um número inteiro de folga.
 * Devolve o deslocamento de cada número em relação ao lugar real.
 */
export function settle(reals: readonly Point[], free: Free, size: number, fixed: readonly Circle[]): Point[] {
  const gap = Math.max(size * 2, TARGET);
  const edge = size / 2 + 10;
  const box = { x0: free.x + edge, y0: free.y + edge, x1: free.x + free.w - edge, y1: free.y + free.h - edge };
  const nodes = reals.map(([tx, ty], i) => ({
    tx,
    ty,
    p: [tx + Math.cos(i * 2.4) * 0.5, ty + Math.sin(i * 2.4) * 0.5] as [number, number],
    inside: tx >= box.x0 - 30 && tx <= box.x1 + 30 && ty >= box.y0 - 30 && ty <= box.y1 + 30,
  }));

  for (let round = 0; round < 180; round += 1) {
    // As últimas rodadas não puxam: a separação final vale inteira.
    const pull = round < 150 ? 0.06 : 0;
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) separate(a.p, nodes[j].p, gap, i * 2.4 + j);
      pushOut(a.p, fixed);
      a.p[0] += (a.tx - a.p[0]) * pull;
      a.p[1] += (a.ty - a.p[1]) * pull;
      if (a.inside) {
        a.p[0] = clamp(a.p[0], box.x0, box.x1);
        a.p[1] = clamp(a.p[1], box.y0, box.y1);
      }
    }
  }
  return nodes.map((node) => [node.p[0] - node.tx, node.p[1] - node.ty] as const);
}

/*
 * A garantia de cada quadro (nas paradas e no meio do voo, em qualquer
 * zoom): os números se afastam até ficar, centro a centro, pelo menos um
 * número e 12 px de folga. Muda `points` no lugar. Determinístico: a mesma
 * câmera dá o mesmo quadro, sem saltos.
 */
export function spread(points: [number, number][], size: number, fixed: readonly Circle[]): void {
  const gap = size + 12;
  for (let round = 0; round < 40; round += 1) {
    let worst = 0;
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        worst = Math.max(worst, separate(points[i], points[j], gap, i * 2.4 + j, 0.05));
      }
      pushOut(points[i], fixed);
    }
    if (worst < 0.3) break;
  }
}

/* O quanto o número aparece: some aos poucos quando sai da área livre. */
export function seenAt([x, y]: Point, free: Free, size: number): number {
  const out = Math.max(free.x - x, x - free.x - free.w, free.y - y, y - free.y - free.h, 0);
  return clamp(1 - out / (size * 1.6));
}

/* A caixa do nome de um número em (x, y), no lado `side`, afastado `push` px. */
export function nameBox(side: Side, push: number, x: number, y: number, size: number, w: number, h: number): Rect {
  const [vx, vy] = SIDES[side];
  const reach = size / 2 + 6 + push;
  const bx = vx === 1 ? x + reach : vx === -1 ? x - reach - w : x - w / 2;
  const by = vy === 1 ? y + reach : vy === -1 ? y - reach - h : y - h / 2;
  return { x: bx, y: by, w, h };
}

/*
 * O lado do nome de um número: à direita, à esquerda, em cima ou embaixo, o
 * primeiro que não cobre outro número nem sai da área livre (na direita da
 * tela, a esquerda vem primeiro). Se os quatro lados cobrem um vizinho, o
 * nome se afasta em degraus de 8 px (até 64) e um fio liga os dois.
 */
export function labelSide(
  index: number,
  [x, y]: Point,
  size: number,
  label: { w: number; h: number },
  all: readonly (Point | null)[],
  free: Free,
): [Side, number] {
  const { w, h } = label;
  const order: Side[] = x > free.x + free.w * 0.62 ? ["end", "start", "top", "bottom"] : ["start", "end", "top", "bottom"];
  const r = size / 2 + 3;
  let best: [Side, number] = [order[0], 0];
  let bestCost = Infinity;

  for (const push of PUSHES) {
    order.forEach((side, rank) => {
      const box = nameBox(side, push, x, y, size, w, h);
      let cost = 0;
      all.forEach((q, j) => {
        if (j === index || !q) return;
        const ox = Math.min(box.x + w, q[0] + r) - Math.max(box.x, q[0] - r);
        const oy = Math.min(box.y + h, q[1] + r) - Math.max(box.y, q[1] - r);
        if (ox > 0 && oy > 0) cost += ox * oy + 400;
      });
      const outX = Math.max(free.x - box.x, box.x + w - free.x - free.w, 0);
      const outY = Math.max(free.y - box.y, box.y + h - free.y - free.h, 0);
      // Lados de reserva e afastamentos pagam um pouco, para não trocar à toa.
      cost += (outX + outY) * h + rank * 0.5 + push * 0.25;
      if (cost < bestCost) {
        bestCost = cost;
        best = [side, push];
      }
    });
    // Achou um lugar limpo: não procura mais longe.
    if (bestCost < 400) break;
  }
  return best;
}

/* Duas caixas se tocam (com uma folga de 4 px na horizontal e 2 na vertical)? */
export function touches(box: Rect, other: Rect): boolean {
  return (
    box.x < other.x + other.w + 4 && box.x + box.w + 4 > other.x && box.y < other.y + other.h + 2 && box.y + box.h + 2 > other.y
  );
}

/*
 * Um nome centrado em (x, y) que cairia sobre a rosa dos ventos vai para o
 * lado dela (direita; sem espaço, esquerda) ou, sem espaço, para baixo.
 */
export function besideRose(x: number, y: number, w: number, h: number, rose: Rect | null, width: number): Point {
  if (!rose || !touches({ x: x - w / 2, y: y - h / 2, w, h }, rose)) return [x, y];
  const right = rose.x + rose.w + 6 + w / 2;
  if (right + w / 2 <= width - 4) return [right, y];
  const left = rose.x - 6 - w / 2;
  if (left - w / 2 >= 4) return [left, y];
  return [x, rose.y + rose.h + 4 + h / 2];
}
