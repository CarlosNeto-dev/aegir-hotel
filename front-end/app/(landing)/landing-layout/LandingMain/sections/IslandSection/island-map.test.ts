import { describe, expect, it } from "vitest";
import { ISLAND, SPOTS } from "@/app/_shared/lib/data/island";
import { boxOf, IMG_PER_UNIT, MAP_UNITS, mercY, nearestGaps, openPath, routeOf, toWorld, WORLD } from "./island-map";

const { map } = ISLAND;

describe("island-map: a projeção (Mercator)", () => {
  it("o canto de cima à esquerda da imagem é a origem do mundo", () => {
    const [x, y] = toWorld(map.latMax, map.lonMin);

    expect(x).toBeCloseTo(0, 9);
    expect(y).toBeCloseTo(0, 9);
  });

  it("o canto de baixo à direita tem a mesma proporção da imagem", () => {
    const [x, y] = toWorld(map.latMin, map.lonMax);

    expect(x).toBeCloseTo(MAP_UNITS, 6);
    expect(y / x).toBeCloseTo(map.height / map.width, 3);
    expect(MAP_UNITS * IMG_PER_UNIT).toBeCloseTo(map.width, 6);
  });

  it("o norte fica em cima: latitude maior, y menor", () => {
    expect(mercY(36.7)).toBeLessThan(mercY(36.6));
    expect(toWorld(36.7, 24.4)[1]).toBeLessThan(toWorld(36.6, 24.4)[1]);
  });
});

describe("island-map: os caminhos", () => {
  it("cada caminho sai do hotel e chega ao lugar", () => {
    SPOTS.forEach((spot) => {
      const route = routeOf(spot);
      const end = toWorld(spot.lat, spot.lon);

      expect(route.length, spot.id).toBeGreaterThan(1);
      expect(route[0]).toEqual(WORLD.hotel);
      expect(route.at(-1)?.[0]).toBeCloseTo(end[0], 9);
      expect(route.at(-1)?.[1]).toBeCloseTo(end[1], 9);
    });
  });

  it("o caminho SVG começa no primeiro ponto, tem uma curva por trecho e acaba no último", () => {
    const path = openPath([
      [0, 0],
      [10, 5],
      [20, 0],
      [30.123, 4.567],
    ]);

    expect(path.startsWith("M0 0")).toBe(true);
    expect(path.match(/C/g)).toHaveLength(3);
    expect(path.endsWith(" 30.12 4.57")).toBe(true);
  });
});

describe("island-map: caixa e vizinhos", () => {
  it("a caixa da ilha contém todos os lugares e o hotel", () => {
    [...WORLD.spots, WORLD.hotel].forEach(([x, y]) => {
      expect(x).toBeGreaterThanOrEqual(WORLD.island.x0);
      expect(x).toBeLessThanOrEqual(WORLD.island.x1);
      expect(y).toBeGreaterThanOrEqual(WORLD.island.y0);
      expect(y).toBeLessThanOrEqual(WORLD.island.y1);
    });
  });

  it("a caixa de pontos soltos vai do menor ao maior", () => {
    expect(
      boxOf([
        [3, -1],
        [-2, 5],
      ]),
    ).toEqual({ x0: -2, y0: -1, x1: 3, y1: 5 });
  });

  it("o vizinho mais perto nunca fica abaixo do piso", () => {
    const gaps = nearestGaps([
      [0, 0],
      [0.1, 0],
      [5, 0],
    ]);

    expect(gaps).toEqual([0.4, 0.4, 4.9]);
  });
});
