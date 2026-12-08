import { describe, expect, it } from "vitest";
import { SPOTS } from "@/app/_shared/lib/data/island";
import { overviewCamera } from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-camera";
import { WORLD } from "@/app/(landing)/landing-layout/LandingMain/sections/IslandSection/island-map";
import { tvChapters } from "@/app/(landing)/landing-tv/tv-chapters";
import { easeInOut, flightMs, freeArea, MINI, spotAt, stepCamera, Z_MAX } from "./tv-island";

const FREE = freeArea(1920, 1080);

describe("tv-island", () => {
  it("o passo 0 é a visão geral; o passo n é o lugar SPOTS[n − 1]", () => {
    expect(spotAt(0)).toBeNull();
    expect(spotAt(1)).toBe(SPOTS[0]);
    expect(spotAt(SPOTS.length)).toBe(SPOTS[SPOTS.length - 1]);
    expect(spotAt(SPOTS.length + 1)).toBeNull();
  });

  it("os itens do capítulo da ilha seguem a mesma ordem dos passos", () => {
    const island = tvChapters({ data: null, error: false, loading: true }).find(({ id }) => id === "ilha");

    expect(island?.visual).toBe("map");
    expect(island?.items).toHaveLength(SPOTS.length + 1);
    island?.items.slice(1).forEach((item, i) => expect(item.label).toBe(SPOTS[i].name));
  });

  it("a visão geral enquadra a ilha inteira", () => {
    expect(stepCamera(0, FREE)).toEqual(overviewCamera(WORLD.island, FREE));
  });

  it("cada lugar chega mais perto que a visão geral, sem passar do zoom máximo", () => {
    const base = stepCamera(0, FREE);

    SPOTS.forEach((_, i) => {
      const cam = stepCamera(i + 1, FREE);
      expect(cam.z).toBeGreaterThanOrEqual(base.z * 1.4 - 1e-9);
      expect(cam.z).toBeLessThanOrEqual(Math.max(Z_MAX, base.z * 1.4) + 1e-9);
    });
  });

  it("o caminho inteiro do hotel até o lugar cabe na área livre", () => {
    SPOTS.forEach((_, i) => {
      const cam = stepCamera(i + 1, FREE);
      WORLD.routes[i].forEach(([x, y]) => {
        const sx = FREE.w / 2 + (x - cam.x) * cam.z;
        const sy = FREE.h / 2 + (y - cam.y) * cam.z;
        expect(sx).toBeGreaterThanOrEqual(-1);
        expect(sx).toBeLessThanOrEqual(FREE.w + 1);
        expect(sy).toBeGreaterThanOrEqual(-1);
        expect(sy).toBeLessThanOrEqual(FREE.h + 1);
      });
    });
  });

  it("o voo dura entre 0,7 s e 1,6 s, vezes o Ritmo", () => {
    expect(flightMs(0)).toBe(700);
    expect(flightMs(100)).toBe(1600);
    expect(flightMs(100, 0.65)).toBeCloseTo(1040);
  });

  it("a curva do voo sai de 0, passa no meio e chega em 1", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
  });

  it("no mapa pequeno, todos os lugares e o hotel caem dentro da caixa da ilha", () => {
    [...MINI.spots, MINI.hotel].forEach(({ left, top }) => {
      expect(parseFloat(left)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(left)).toBeLessThanOrEqual(100);
      expect(parseFloat(top)).toBeGreaterThanOrEqual(0);
      expect(parseFloat(top)).toBeLessThanOrEqual(100);
    });
  });
});
