import { ISLAND } from "@/app/_shared/lib/data/island";
import { clamp } from "@/app/_shared/lib/scroll-frame";

/*
 * O mar além da imagem do mapa, sem DOM. A imagem foi escurecida em
 * retângulo nas bordas (o mar aberto), mas o mar logo dentro da borda é mais
 * claro: no zoom, a borda aparecia como uma moldura. Aqui a imagem reduzida
 * (1 px = 20 px) tem a borda de dentro estendida para fora e levada devagar
 * até a cor do canto da imagem, numa tela pequena que o navegador amplia.
 */

const MAP = ISLAND.map;

/* A tela pequena: a imagem com `sw` × `sh` px e `q` px de mar em volta. */
export const PAD = { sw: 180, sh: Math.round((180 * MAP.height) / MAP.width), q: 60 } as const;

/* A faixa escurecida da imagem tem ~205 px; a borda "boa" fica a 270 (em px da tela pequena). */
export const PAD_EDGE = Math.round(270 / (MAP.width / PAD.sw));

/* O smoothstep: 0 até `e0`, 1 a partir de `e1` e uma curva macia entre os dois. */
export function smooth(e0: number, e1: number, x: number): number {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

/*
 * Os pixels RGBA da tela do mar: `src` é a imagem reduzida (sw × sh), `deep`
 * é a cor do mar aberto. Cada pixel de fora copia o pixel mais perto da borda
 * boa e vai para `deep` conforme se afasta dela.
 */
export function padPixels(
  src: Uint8ClampedArray,
  deep: readonly [number, number, number],
  sw: number = PAD.sw,
  sh: number = PAD.sh,
  q: number = PAD.q,
  edge: number = PAD_EDGE,
): Uint8ClampedArray {
  const width = sw + q * 2;
  const height = sh + q * 2;
  const out = new Uint8ClampedArray(width * height * 4);
  for (let v = 0; v < height; v += 1) {
    for (let u = 0; u < width; u += 1) {
      const x = u - q;
      const y = v - q;
      const cx = Math.min(Math.max(x, edge), sw - 1 - edge);
      const cy = Math.min(Math.max(y, edge), sh - 1 - edge);
      const k = smooth(0, q + edge - 6, Math.hypot(x - cx, y - cy));
      const i = (cy * sw + cx) * 4;
      const o = (v * width + u) * 4;
      out[o] = src[i] + (deep[0] - src[i]) * k;
      out[o + 1] = src[i + 1] + (deep[1] - src[i + 1]) * k;
      out[o + 2] = src[i + 2] + (deep[2] - src[i + 2]) * k;
      out[o + 3] = 255;
    }
  }
  return out;
}
