import { describe, expect, it } from "vitest";
import { PAD, PAD_EDGE, padPixels, smooth } from "./island-sea";

const DEEP = [10, 20, 30] as const;

/* Uma imagem reduzida de uma cor só (o "mar de dentro"). */
function flat(sw: number, sh: number, rgb: readonly [number, number, number]) {
  const src = new Uint8ClampedArray(sw * sh * 4);
  for (let i = 0; i < src.length; i += 4) {
    src[i] = rgb[0];
    src[i + 1] = rgb[1];
    src[i + 2] = rgb[2];
    src[i + 3] = 255;
  }
  return src;
}

function pixel(out: Uint8ClampedArray, width: number, u: number, v: number) {
  const o = (v * width + u) * 4;
  return [out[o], out[o + 1], out[o + 2], out[o + 3]];
}

describe("island-sea: o mar além da imagem", () => {
  it("a tela pequena guarda a proporção da imagem do mapa", () => {
    expect(PAD.sw).toBe(180);
    expect(PAD.sh).toBe(120);
    expect(PAD_EDGE).toBe(14);
  });

  it("a transição é suave e presa entre 0 e 1", () => {
    expect(smooth(0, 10, -5)).toBe(0);
    expect(smooth(0, 10, 5)).toBe(0.5);
    expect(smooth(0, 10, 15)).toBe(1);
  });

  const sw = 40;
  const sh = 30;
  const q = 20;
  const edge = 4;
  const width = sw + q * 2;
  const out = padPixels(flat(sw, sh, [200, 210, 220]), DEEP, sw, sh, q, edge);

  it("tem a imagem mais a margem de mar em volta, toda opaca", () => {
    expect(out.length).toBe(width * (sh + q * 2) * 4);
    for (let i = 3; i < out.length; i += 4) expect(out[i]).toBe(255);
  });

  it("dentro da borda boa, a cor é a da imagem", () => {
    expect(pixel(out, width, q + sw / 2, q + sh / 2)).toEqual([200, 210, 220, 255]);
  });

  it("no canto de fora, a cor já é a do mar aberto", () => {
    expect(pixel(out, width, 0, 0)).toEqual([...DEEP, 255]);
  });
});
