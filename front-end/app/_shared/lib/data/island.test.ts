import { describe, expect, it } from "vitest";
import { BOATS, ISLAND, OUTLINE, ROADS, SPOT_TYPES, SPOTS, tripTime, type LatLon } from "./island";

const { map } = ISLAND;

function insideMap([lat, lon]: LatLon) {
  return lat >= map.latMin && lat <= map.latMax && lon >= map.lonMin && lon <= map.lonMax;
}

describe("os lugares da ilha", () => {
  it("têm ids únicos", () => {
    const ids = SPOTS.map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("vão do mais perto ao mais longe do hotel", () => {
    const minutes = SPOTS.map((spot) => spot.minutes);

    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  });

  it("têm um caminho desenhado: de carro pelas estradas, de barco pelo mar", () => {
    SPOTS.forEach(({ id, mode }) => {
      const path = mode === "carro" ? ROADS[id] : BOATS[id];
      expect(path, id).toBeDefined();
    });
  });

  it("começam no hotel e terminam no lugar", () => {
    SPOTS.forEach(({ id, mode, lat, lon }) => {
      const path = (mode === "carro" ? ROADS[id] : BOATS[id]) ?? [];
      expect(path[0]).toEqual([ISLAND.hotel.lat, ISLAND.hotel.lon]);
      expect(path.at(-1)).toEqual([lat, lon]);
    });
  });

  it("ficam dentro do mapa, assim como os caminhos e o contorno", () => {
    const points: LatLon[] = [
      ...SPOTS.map(({ lat, lon }) => [lat, lon] as const),
      ...Object.values(ROADS).flat(),
      ...Object.values(BOATS).flat(),
      ...OUTLINE,
    ];

    points.forEach((point) => expect(insideMap(point), point.join(", ")).toBe(true));
  });

  it("só mostram as abas que têm algum lugar, com Todos primeiro", () => {
    expect(SPOT_TYPES[0].id).toBe("todos");
    SPOT_TYPES.slice(1).forEach(({ id }) => {
      expect(SPOTS.some((spot) => spot.type === id), id).toBe(true);
    });
  });

  it("dizem quantos são por extenso", () => {
    expect(ISLAND.lead).toMatch(/^Estes são os quatorze lugares/);
  });
});

describe("tripTime", () => {
  it("escreve minutos e horas", () => {
    expect(tripTime(15)).toBe("15 min");
    expect(tripTime(60)).toBe("1 h");
    expect(tripTime(75)).toBe("1 h 15");
  });
});
