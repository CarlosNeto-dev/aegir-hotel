import { describe, expect, it } from "vitest";
import { flight, mixCam, overviewCamera, stepCameras, toScreen, zoomPath, type Camera, type Free } from "./island-camera";
import { WORLD } from "./island-map";

const free: Free = { x: 600, y: 120, w: 1200, h: 800 };
const side = Math.min(free.w, free.h);

describe("island-camera: a visão geral", () => {
  it("a ilha inteira cabe na área livre", () => {
    const cam = overviewCamera(WORLD.island, free);
    const [left, top] = toScreen(cam, free, [WORLD.island.x0, WORLD.island.y0]);
    const [right, bottom] = toScreen(cam, free, [WORLD.island.x1, WORLD.island.y1]);

    expect(left).toBeGreaterThanOrEqual(free.x);
    expect(top).toBeGreaterThanOrEqual(free.y);
    expect(right).toBeLessThanOrEqual(free.x + free.w);
    expect(bottom).toBeLessThanOrEqual(free.y + free.h);
  });

  it("o centro da câmera cai no centro da área livre", () => {
    const cam: Camera = { x: 10, y: 20, z: 3 };

    expect(toScreen(cam, free, [10, 20])).toEqual([free.x + free.w / 2, free.y + free.h / 2]);
  });
});

describe("island-camera: o voo da rolagem", () => {
  const a: Camera = { x: 0, y: 0, z: 40 };
  const b: Camera = { x: 300, y: 0, z: 40 };

  it("começa numa câmera e acaba na outra", () => {
    expect(flight(a, b, 0, free)).toBe(a);
    expect(flight(a, b, 1, free)).toBe(b);
  });

  it("se afasta no meio quando os dois lugares não cabem juntos", () => {
    const mid = flight(a, b, 0.5, free);

    expect(mid.x).toBeCloseTo(150);
    expect(mid.z).toBeLessThan(a.z);
  });

  it("a câmera do meio mistura o zoom em escala log", () => {
    const mid = mixCam({ x: 0, y: 0, z: 1 }, { x: 10, y: 10, z: 100 }, 0.5);

    expect(mid.x).toBe(5);
    expect(mid.z).toBeCloseTo(10, 9);
  });
});

describe("island-camera: o voo de van Wijk (clique)", () => {
  it("parte da câmera atual e chega exatamente à do lugar", () => {
    const a: Camera = { x: 0, y: 0, z: 10 };
    const b: Camera = { x: 120, y: -40, z: 30 };
    const path = zoomPath(a, b, side);
    const start = path.at(0);

    expect(start.x).toBeCloseTo(a.x, 6);
    expect(start.y).toBeCloseTo(a.y, 6);
    expect(start.z).toBeCloseTo(a.z, 6);
    expect(path.at(1)).toEqual(b);
    expect(path.S).toBeGreaterThan(0);
  });

  it("num voo longo, a câmera se afasta antes de chegar", () => {
    const a: Camera = { x: 0, y: 0, z: 30 };
    const b: Camera = { x: 400, y: 0, z: 30 };
    const mid = zoomPath(a, b, side).at(0.5);

    expect(mid.z).toBeLessThan(30);
    expect(mid.x).toBeCloseTo(200, 0);
  });

  it("no mesmo lugar, só o zoom muda", () => {
    const a: Camera = { x: 5, y: 5, z: 10 };
    const b: Camera = { x: 5, y: 5, z: 40 };
    const path = zoomPath(a, b, side);
    const mid = path.at(0.5);

    expect(mid.x).toBe(5);
    expect(mid.z).toBeCloseTo(20, 6);
    expect(path.S).toBeCloseTo(Math.log(4) / 1.25, 6);
  });
});

describe("island-camera: as câmeras dos passos", () => {
  const base = overviewCamera(WORLD.island, free);
  const cams = stepCameras(WORLD.spots, WORLD.nearest, base, { minSep: 76, zMax: base.z * 10 });

  it("abrem e fecham na ilha inteira, com um passo por lugar", () => {
    expect(cams).toHaveLength(WORLD.spots.length + 2);
    expect(cams[0]).toBe(base);
    expect(cams.at(-1)).toBe(base);
  });

  it("cada lugar fica entre 2× e 7× a ilha inteira, centrado nele", () => {
    cams.slice(1, -1).forEach((cam, i) => {
      expect(cam.x).toBe(WORLD.spots[i][0]);
      expect(cam.z).toBeGreaterThanOrEqual(base.z * 2 - 1e-9);
      expect(cam.z).toBeLessThanOrEqual(base.z * 7 + 1e-9);
    });
  });

  it("o teto do zoom vale para todos", () => {
    const capped = stepCameras(WORLD.spots, WORLD.nearest, base, { minSep: 76, zMax: base.z * 2.5 });

    capped.forEach((cam) => expect(cam.z).toBeLessThanOrEqual(base.z * 2.5 + 1e-9));
  });
});
