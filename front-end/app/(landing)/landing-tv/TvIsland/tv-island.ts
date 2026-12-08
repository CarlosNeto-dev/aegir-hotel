import { ISLAND, SPOTS, type Spot } from "@/app/_shared/lib/data/island";
import { clamp } from "@/app/_shared/lib/scroll-frame";
import {
  overviewCamera,
  type Camera,
  type Free,
} from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-camera";
import {
  boxOf,
  IMG_PER_UNIT,
  WORLD,
} from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-map";

/*
 * As contas da ilha na TV, sem DOM. O mundo (coordenadas, caminhos) e o voo
 * da câmera são os mesmos da seção comum (island-map.ts e island-camera.ts);
 * aqui fica só o que a TV decide: onde o mapa aparece na tela, como cada
 * passo é enquadrado e quanto dura o voo.
 *
 * Os passos: 0 = a ilha inteira; 1…n = um lugar cada (SPOTS[passo − 1]).
 */

/*
 * A área livre do mapa dentro do quadro 16:9 da TV, em frações dele: à
 * direita do cartão (que ocupa de 4u a 34u), abaixo da dica e acima da
 * linha dos lugares.
 */
export const FREE_FRACTION = { x: 0.37, y: 0.12, w: 0.6, h: 0.68 } as const;

/* O zoom mais perto: 1,25 px da tela por px da imagem, para o relevo não borrar. */
export const Z_MAX = IMG_PER_UNIT * 1.25;

/* O lugar de um passo, ou null na visão geral. */
export function spotAt(step: number): Spot | null {
  return step > 0 ? (SPOTS[step - 1] ?? null) : null;
}

/* A área livre (FREE_FRACTION) em px, para um quadro com este tamanho. */
export function freeArea(width: number, height: number): Free {
  return {
    x: width * FREE_FRACTION.x,
    y: height * FREE_FRACTION.y,
    w: width * FREE_FRACTION.w,
    h: height * FREE_FRACTION.h,
  };
}

/*
 * A câmera de um passo. Na visão geral, a ilha inteira. Num lugar, o caminho
 * inteiro do hotel até ele (estrada ou mar), com folga, nunca mais longe que
 * 1,4× a visão geral nem mais perto que Z_MAX.
 */
export function stepCamera(step: number, free: Free): Camera {
  const base = overviewCamera(WORLD.island, free);
  if (!spotAt(step)) return base;

  const box = boxOf(WORLD.routes[step - 1]);
  const w = Math.max(box.x1 - box.x0, 1e-3);
  const h = Math.max(box.y1 - box.y0, 1e-3);
  const near = Math.max(Z_MAX, base.z * 1.4);

  return {
    x: (box.x0 + box.x1) / 2,
    y: (box.y0 + box.y1) / 2,
    z: clamp(Math.min((free.w * 0.78) / w, (free.h * 0.7) / h), base.z * 1.4, near),
  };
}

/*
 * Quanto dura o voo, em ms: proporcional ao comprimento S do caminho da
 * câmera (zoomPath), entre 0,7 s e 1,6 s, vezes o Ritmo dos Ajustes.
 */
export function flightMs(S: number, pace = 1): number {
  return clamp(S * 420, 700, 1600) * pace;
}

/* Acelera e freia (a mesma curva nas duas pontas). */
export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/* A caixa da ilha no mundo e o tamanho dela: a base das contas do MINI. */
const ISLAND_BOX = WORLD.island;
const BOX_W = ISLAND_BOX.x1 - ISLAND_BOX.x0;
const BOX_H = ISLAND_BOX.y1 - ISLAND_BOX.y0;

/* Um valor em % para o CSS, com no máximo duas casas decimais. */
function percent(value: number): string {
  return `${(Math.round(value * 100) / 100).toString()}%`;
}

/*
 * O mapa pequeno do cartão do arco: a caixa da ilha preenche o cartão. Tudo
 * em % da caixa, para o CSS escalar junto: onde a imagem fica e onde cai
 * cada ponto (os lugares e o hotel).
 */
export const MINI = {
  /* A proporção da caixa da ilha (largura / altura). */
  aspect: BOX_W / BOX_H,
  image: {
    left: percent((-ISLAND_BOX.x0 / BOX_W) * 100),
    top: percent((-ISLAND_BOX.y0 / BOX_H) * 100),
    width: percent((ISLAND.map.width / IMG_PER_UNIT / BOX_W) * 100),
    height: percent((ISLAND.map.height / IMG_PER_UNIT / BOX_H) * 100),
  },
  spots: WORLD.spots.map(([x, y]) => ({
    left: percent(((x - ISLAND_BOX.x0) / BOX_W) * 100),
    top: percent(((y - ISLAND_BOX.y0) / BOX_H) * 100),
  })),
  hotel: {
    left: percent(((WORLD.hotel[0] - ISLAND_BOX.x0) / BOX_W) * 100),
    top: percent(((WORLD.hotel[1] - ISLAND_BOX.y0) / BOX_H) * 100),
  },
} as const;
