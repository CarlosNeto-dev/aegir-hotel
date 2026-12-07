import { clamp, lerp } from "@/app/_shared/lib/scroll-frame";
import type { Box, Point } from "./island-map";

/*
 * A câmera do mapa, sem DOM. A câmera { x, y, z } põe o ponto (x, y) do
 * mundo no centro da área livre (a parte da tela onde o mapa aparece), com
 * z pixels por unidade.
 */

/* O ponto do mundo no centro da área livre e o zoom, em px por unidade. */
export type Camera = { x: number; y: number; z: number };

/* A área livre, em px a partir do canto do palco. */
export type Free = { x: number; y: number; w: number; h: number };

/* Um voo de zoomPath: `at(s)` dá a câmera na fração `s` (0 a 1) do caminho. */
export type ZoomPath = { S: number; at: (s: number) => Camera };

/* Os limites do zoom de cada lugar em stepCameras. */
export type StepOptions = {
  /* A distância mínima, em px, entre um lugar e o vizinho mais perto. */
  minSep: number;
  /* O teto do zoom (px por unidade). */
  zMax: number;
};

/* A ilha inteira na área livre, com uma folga. */
export function overviewCamera(box: Box, free: Free): Camera {
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  return {
    x: (box.x0 + box.x1) / 2,
    y: (box.y0 + box.y1) / 2,
    z: Math.min((free.w * 0.92) / w, (free.h * 0.86) / h),
  };
}

/* Onde o ponto do mundo cai na tela (em px, a partir do canto do palco). */
export function toScreen(cam: Camera, free: Free, [x, y]: Point): [number, number] {
  return [free.x + free.w / 2 + (x - cam.x) * cam.z, free.y + free.h / 2 + (y - cam.y) * cam.z];
}

/*
 * O voo da rolagem, de uma câmera a outra: o centro anda em linha reta e o
 * zoom (em escala log) faz uma curva que se afasta quando os dois pontos não
 * cabem juntos na tela.
 */
export function flight(a: Camera, b: Camera, t: number, free: Free): Camera {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const dx = Math.abs(b.x - a.x) || 1e-6;
  const dy = Math.abs(b.y - a.y) || 1e-6;
  const fit = Math.min((free.w * 0.7) / dx, (free.h * 0.7) / dy);
  const la = Math.log(a.z);
  const lb = Math.log(b.z);
  const lm = Math.min(la, lb, Math.log(fit));
  const lz = (1 - t) * (1 - t) * la + 2 * t * (1 - t) * lm + t * t * lb;
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: Math.exp(lz) };
}

/* Uma câmera entre duas: centro em linha reta, zoom em escala log. */
export function mixCam(a: Camera, b: Camera, t: number): Camera {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), t)) };
}

/*
 * O voo "suave e eficiente" de van Wijk e Nuij (2003), o mesmo do
 * d3.interpolateZoom: a câmera se afasta um pouco, desliza e se aproxima,
 * numa velocidade de tela constante. `side` é o lado menor da área livre, em
 * px. S é o comprimento do caminho (serve para a duração do voo).
 */
export function zoomPath(a: Camera, b: Camera, side: number, rho = 1.25): ZoomPath {
  const w0 = side / a.z;
  const w1 = side / b.z;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const r2 = rho * rho;

  // Mesmo centro: só o zoom muda.
  if (d2 < 1e-9) {
    const s0 = Math.log(w1 / w0) / rho;
    return {
      S: Math.abs(s0),
      at: (s) => (s >= 1 ? { ...b } : { x: a.x + dx * s, y: a.y + dy * s, z: side / (w0 * Math.exp(rho * s * s0)) }),
    };
  }

  const d1 = Math.sqrt(d2);
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d1);
  const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d1);
  const q0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const q1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const S = (q1 - q0) / rho;
  const c0 = Math.cosh(q0);

  return {
    S,
    at: (s) => {
      if (s >= 1) return { ...b };
      const q = rho * s * S + q0;
      const u = (w0 / (r2 * d1)) * (c0 * Math.tanh(q) - Math.sinh(q0));
      return { x: a.x + u * dx, y: a.y + u * dy, z: side / ((w0 * c0) / Math.cosh(q)) };
    },
  };
}

/*
 * As câmeras de todos os passos: 0 = a ilha inteira, 1…n = um lugar cada,
 * n + 1 = a ilha inteira de novo. O zoom de cada lugar afasta o vizinho mais
 * perto `minSep` px, entre 2× e 7× a ilha inteira, sem passar do teto.
 */
export function stepCameras(
  points: readonly Point[],
  nearest: readonly number[],
  base: Camera,
  { minSep, zMax }: StepOptions,
): Camera[] {
  const spots = points.map(([x, y], i) => ({
    x,
    y,
    z: Math.min(clamp(minSep / nearest[i], base.z * 2, base.z * 7), zMax),
  }));
  return [base, ...spots, base];
}
