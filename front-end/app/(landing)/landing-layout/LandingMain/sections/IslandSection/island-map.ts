import {
  BOATS,
  ISLAND,
  ISLAND_PLACES,
  OUTLINE,
  ROADS,
  SPOTS,
  type LatLon,
  type Spot,
} from "@/app/_shared/lib/data/island";

/*
 * O mundo do mapa da ilha, sem DOM. O mapa é uma imagem de relevo em Web
 * Mercator (ISLAND.map). O mundo usa a mesma projeção, com a origem no canto
 * de cima à esquerda da imagem e 1 unidade ≈ 0,001° de latitude:
 * x = (mx − mx0) · 360 · cos φ · 1000 (mx, my = Mercator normalizado).
 */

/* Um ponto do mundo (ou da tela, em px, quando já passou pela câmera). */
export type Point = readonly [x: number, y: number];

/* Uma caixa pelos cantos: de (x0, y0) a (x1, y1). */
export type Box = { x0: number; y0: number; x1: number; y1: number };

const MAP = ISLAND.map;

/* Mil unidades do mundo por grau: 1 unidade ≈ 0,001°. */
const K = 1000;

/* A longitude em Mercator normalizado (0 a 1). */
export function mercX(lon: number): number {
  return (lon + 180) / 360;
}

/* A latitude em Mercator normalizado (0 no alto, 1 embaixo). */
export function mercY(lat: number): number {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
}

/*
 * A escala da projeção: o cosseno da latitude média do mapa, o canto de cima
 * à esquerda da imagem em Mercator (a origem do mundo) e quantas unidades do
 * mundo vale 1 de Mercator.
 */
const COS = Math.cos((((MAP.latMin + MAP.latMax) / 2) * Math.PI) / 180);

const MX0 = mercX(MAP.lonMin);

const MY0 = mercY(MAP.latMax);

const UNIT = 360 * COS * K;

/* Latitude e longitude no mundo do mapa. */
export function toWorld(lat: number, lon: number): Point {
  return [(mercX(lon) - MX0) * UNIT, (mercY(lat) - MY0) * UNIT];
}

/* O mesmo, para um par [lat, lon] dos dados da ilha. */
function fromLatLon([lat, lon]: LatLon): Point {
  return toWorld(lat, lon);
}

/* A largura da imagem no mundo e quantos pixels dela cabem em uma unidade. */
export const MAP_UNITS = (mercX(MAP.lonMax) - MX0) * UNIT;
export const IMG_PER_UNIT = MAP.width / MAP_UNITS;

/* A menor caixa que contém todos os pontos. */
export function boxOf(points: readonly Point[]): Box {
  return points.reduce<Box>(
    (box, [x, y]) => ({
      x0: Math.min(box.x0, x),
      y0: Math.min(box.y0, y),
      x1: Math.max(box.x1, x),
      y1: Math.max(box.y1, y),
    }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
  );
}

/* A distância de cada ponto ao vizinho mais perto (nunca menos que `floor`). */
export function nearestGaps(points: readonly Point[], floor = 0.4): number[] {
  return points.map(([x, y], i) => {
    let best = Infinity;
    points.forEach(([qx, qy], j) => {
      if (i !== j) best = Math.min(best, Math.hypot(x - qx, y - qy));
    });
    return Math.max(best, floor);
  });
}

/* O caminho do hotel ao lugar: a estrada real (de carro) ou o caminho pelo mar (de barco). */
export function routeOf(spot: Spot): Point[] {
  const path = (spot.mode === "barco" ? BOATS[spot.id] : ROADS[spot.id]) ?? [];
  if (path.length > 1) return path.map(fromLatLon);
  return [toWorld(ISLAND.hotel.lat, ISLAND.hotel.lon), toWorld(spot.lat, spot.lon)];
}

/* Duas casas decimais nas coordenadas do caminho SVG. */
function fix(value: number): number {
  return Math.round(value * 100) / 100;
}

/*
 * Um caminho SVG suave que passa por todos os pontos (Catmull-Rom escrito
 * como curvas de Bézier): cada trecho usa o ponto de antes e o de depois.
 */
export function openPath(points: readonly Point[]): string {
  const last = points.length - 1;
  let path = `M${fix(points[0][0])} ${fix(points[0][1])}`;
  for (let i = 0; i < last; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(last, i + 2)];
    path +=
      `C${fix(p1[0] + (p2[0] - p0[0]) / 6)} ${fix(p1[1] + (p2[1] - p0[1]) / 6)} ` +
      `${fix(p2[0] - (p3[0] - p1[0]) / 6)} ${fix(p2[1] - (p3[1] - p1[1]) / 6)} ` +
      `${fix(p2[0])} ${fix(p2[1])}`;
  }
  return path;
}

/* Os lugares no mundo: a lista do WORLD e a caixa da ilha usam os mesmos. */
const spots = SPOTS.map((spot) => toWorld(spot.lat, spot.lon));

/* Tudo o que a cena desenha, já no mundo. Calculado uma vez. */
export const WORLD = {
  spots,
  hotel: toWorld(ISLAND.hotel.lat, ISLAND.hotel.lon),
  /* O porto e o aeroporto, nessa ordem. */
  pois: [toWorld(ISLAND.port.lat, ISLAND.port.lon), toWorld(ISLAND.airport.lat, ISLAND.airport.lon)],
  /* O nome da baía vai no fundo da ferradura; o do mar, no alto à esquerda. */
  bay: toWorld(ISLAND.bay.lat - 0.016, ISLAND.bay.lon + 0.033),
  sea: toWorld(36.77, 24.345),
  places: ISLAND_PLACES.map((place) => toWorld(place.lat, place.lon)),
  routes: SPOTS.map(routeOf),
  /* A caixa da ilha (contorno + lugares), para a visão geral. */
  island: boxOf([...OUTLINE.map(fromLatLon), ...spots]),
  /* O vizinho mais perto de cada lugar: define o zoom do passo. */
  nearest: nearestGaps(spots),
} as const;
