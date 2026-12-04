import { describe, expect, it } from "vitest";
import {
  captionPose,
  deckDepth,
  jitterFor,
  planSheet,
  PRINT_ASPECT,
  sceneTimeline,
  scenePose,
  seeded,
  type SceneGeometry,
} from "./gallery-layout";

const COUNT = 31;
const jitter = Array.from({ length: COUNT }, (_, index) => jitterFor(index));
const area = { x: 40, y: 300, w: 1800, h: 600 };
const PRINT_WIDTH = 800;

function geometry(): SceneGeometry {
  return {
    pw: PRINT_WIDTH,
    ph: PRINT_WIDTH * PRINT_ASPECT,
    px: 900,
    py: 200,
    jit: 11,
    out: 1300,
    cells: planSheet(area, PRINT_WIDTH, 1920, jitter),
  };
}

describe("gallery-layout", () => {
  it("o acaso é fixo: a mesma foto sai igual a cada visita", () => {
    expect(seeded(4, 2)).toBe(seeded(4, 2));
    expect(jitterFor(7)).toEqual(jitterFor(7));
    expect(seeded(4, 2)).toBeGreaterThanOrEqual(0);
    expect(seeded(4, 2)).toBeLessThan(1);
  });

  it("na pilha as cópias alternam o lado e ficam entre 1,5° e 3°", () => {
    for (const [index, item] of jitter.entries()) {
      expect(Math.sign(item.rot)).toBe(index % 2 === 0 ? -1 : 1);
      expect(Math.abs(item.rot)).toBeGreaterThanOrEqual(1.5);
      expect(Math.abs(item.rot)).toBeLessThanOrEqual(3);
      expect(Math.abs(item.top)).toBeLessThanOrEqual(0.5);
    }
  });

  it("a prova de contato cabe na área, com todas as cópias do mesmo tamanho", () => {
    const cells = planSheet(area, PRINT_WIDTH, 1920, jitter);
    const scale = cells[0].s;

    expect(cells).toHaveLength(COUNT);
    for (const cell of cells) {
      expect(cell.s).toBe(scale);
      const width = PRINT_WIDTH * scale;
      const centerX = cell.x + PRINT_WIDTH / 2;
      const centerY = cell.y + (PRINT_WIDTH * PRINT_ASPECT) / 2;
      // O desvio de mesa (até 0,3 do vão) pode passar um pouco da borda.
      expect(centerX - width / 2).toBeGreaterThan(area.x - 12);
      expect(centerX + width / 2).toBeLessThan(area.x + area.w + 12);
      expect(centerY).toBeGreaterThan(area.y);
      expect(centerY).toBeLessThan(area.y + area.h);
    }
  });

  it("a linha do tempo tem um passo por cópia, mais a mesa e a pausa", () => {
    const timeline = sceneTimeline(COUNT);

    expect(timeline.last).toBe(COUNT - 1);
    expect(timeline.total).toBeCloseTo(0.4 + 30 + 0.25 + 8 + 1.6);
  });

  it("a cópia que volta para a mesa fica opaca no começo do caminho", () => {
    const geo = geometry();
    const timeline = sceneTimeline(COUNT);
    const pushed = scenePose(0, timeline.last, 0, geo, jitter);
    const early = scenePose(0, timeline.last, 0.3, geo, jitter);

    expect(pushed.o).toBe(0);
    expect(early.o).toBe(1);
    expect(early.x).not.toBeCloseTo(geo.cells[0].x);
  });

  it("a sombra de levantar só existe na pilha, nunca na mesa abrindo", () => {
    const geo = geometry();
    const timeline = sceneTimeline(COUNT);

    expect(scenePose(0, timeline.last, 0, geo, jitter).lift).toBe(1);
    for (const spread of [0.01, 0.3, 0.7, 1]) {
      for (let index = 0; index < COUNT; index += 1) {
        expect(scenePose(index, timeline.last, spread, geo, jitter).lift).toBe(0);
      }
    }
  });

  it("no começo só a cópia de cima aceita clique, quase reta e sem sombra", () => {
    const geo = geometry();
    const top = scenePose(0, 0, 0, geo, jitter);
    const second = scenePose(1, 0, 0, geo, jitter);

    expect(top.live).toBe(true);
    expect(top.r).toBeCloseTo(jitter[0].top);
    expect(top.lift).toBe(0);
    expect(second.live).toBe(false);
    expect(second.r).toBeCloseTo(jitter[1].rot);
  });

  it("a cópia empurrada sai para a direita e some", () => {
    const geo = geometry();
    const pushed = scenePose(0, 1, 0, geo, jitter);

    expect(pushed.x).toBeGreaterThan(geo.px + geo.out * 0.9);
    expect(pushed.o).toBe(0);
  });

  it("do fundo da pilha só aparecem as quatro de cima", () => {
    const geo = geometry();

    expect(scenePose(3, 0, 0, geo, jitter).o).toBe(1);
    expect(scenePose(4, 0, 0, geo, jitter).o).toBe(0);
  });

  it("com a mesa aberta toda cópia vai para a sua célula e aceita clique", () => {
    const geo = geometry();
    const timeline = sceneTimeline(COUNT);

    for (let index = 0; index < COUNT; index += 1) {
      const pose = scenePose(index, timeline.last, 1, geo, jitter);
      expect(pose.x).toBeCloseTo(geo.cells[index].x);
      expect(pose.y).toBeCloseTo(geo.cells[index].y);
      expect(pose.s).toBeCloseTo(geo.cells[index].s);
      expect(pose.o).toBe(1);
      expect(pose.live).toBe(true);
    }
  });

  it("a legenda troca junto com a cópia e some quando a mesa abre", () => {
    expect(captionPose(0, 0, 0, COUNT).alpha).toBe(1);
    expect(captionPose(1, 0, 0, COUNT).alpha).toBe(0);
    expect(captionPose(0, 1, 0, COUNT).alpha).toBe(0);
    expect(captionPose(1, 1, 0, COUNT).alpha).toBe(1);
    expect(captionPose(COUNT - 1, COUNT - 1, 1, COUNT).alpha).toBe(0);
  });

  it("no celular a pilha gira: depois da última vem a primeira", () => {
    expect(deckDepth(5, 5, COUNT)).toBe(0);
    expect(deckDepth(6, 5, COUNT)).toBe(1);
    expect(deckDepth(4, 5, COUNT)).toBe(COUNT - 1);
    expect(deckDepth(0, COUNT - 1, COUNT)).toBe(1);
  });
});
