import { describe, expect, it } from "vitest";
import type { Free } from "./island-camera";
import { besideRose, labelSide, nameBox, obstacles, seenAt, settle, spread, touches } from "./island-labels";
import type { Point } from "./island-map";

const free: Free = { x: 0, y: 0, w: 1000, h: 700 };
const SIZE = 26;

function minDistance(points: readonly Point[]): number {
  let best = Infinity;
  points.forEach((a, i) =>
    points.slice(i + 1).forEach((b) => {
      best = Math.min(best, Math.hypot(a[0] - b[0], a[1] - b[1]));
    }),
  );
  return best;
}

describe("island-labels: os números não se cobrem", () => {
  const cluster: Point[] = [
    [500, 350],
    [504, 352],
    [498, 356],
    [506, 346],
  ];

  it("nas paradas, os números colados abrem em leque a pelo menos 44 px", () => {
    const offsets = settle(cluster, free, SIZE, []);
    const placed = cluster.map(([x, y], i) => [x + offsets[i][0], y + offsets[i][1]] as const);

    expect(minDistance(placed)).toBeGreaterThan(Math.max(SIZE * 2, 44) - 1);
  });

  it("um número sozinho fica no lugar real", () => {
    const [offset] = settle([[300, 300]], free, SIZE, []);

    expect(Math.hypot(offset[0], offset[1])).toBeLessThan(1);
  });

  it("o número sai de cima do hotel, do porto e do aeroporto", () => {
    const fixed = obstacles([300, 300], [[600, 200]], SIZE);
    const [offset] = settle([[600, 200]], free, SIZE, fixed);

    expect(Math.hypot(offset[0], offset[1])).toBeGreaterThan(SIZE / 2 + 4);
  });

  it("em cada quadro, os números ficam a um número e 12 px", () => {
    const points = cluster.map(([x, y]) => [x, y] as [number, number]);
    spread(points, SIZE, []);

    expect(minDistance(points)).toBeGreaterThan(SIZE + 12 - 0.5);
  });
});

describe("island-labels: o lado do nome", () => {
  const label = { w: 120, h: 24 };

  it("um número sozinho põe o nome à direita, colado", () => {
    expect(labelSide(0, [300, 300], SIZE, label, [[300, 300]], free)).toEqual(["start", 0]);
  });

  it("na direita da tela, o nome vai para a esquerda", () => {
    expect(labelSide(0, [900, 300], SIZE, label, [[900, 300]], free)).toEqual(["end", 0]);
  });

  it("com um vizinho à direita, o nome troca de lado", () => {
    const all: Point[] = [
      [300, 300],
      [360, 300],
    ];

    expect(labelSide(0, all[0], SIZE, label, all, free)[0]).not.toBe("start");
  });

  it("a caixa do nome fica ao lado do número, com a folga", () => {
    expect(nameBox("start", 0, 100, 100, 20, 50, 10)).toEqual({ x: 116, y: 95, w: 50, h: 10 });
    expect(nameBox("top", 8, 100, 100, 20, 50, 10)).toEqual({ x: 75, y: 66, w: 50, h: 10 });
  });
});

describe("island-labels: bordas e rosa dos ventos", () => {
  it("o número some aos poucos fora da área livre", () => {
    expect(seenAt([500, 350], free, SIZE)).toBe(1);
    expect(seenAt([free.w + SIZE * 0.8, 350], free, SIZE)).toBeCloseTo(0.5);
    expect(seenAt([free.w + SIZE * 2, 350], free, SIZE)).toBe(0);
  });

  it("caixas que se tocam (com folga) contam como cobertas", () => {
    expect(touches({ x: 0, y: 0, w: 10, h: 10 }, { x: 12, y: 0, w: 10, h: 10 })).toBe(true);
    expect(touches({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it("um nome sobre a rosa vai para o lado dela", () => {
    const rose = { x: 800, y: 50, w: 120, h: 120 };

    expect(besideRose(300, 300, 80, 20, rose, 1000)).toEqual([300, 300]);
    expect(besideRose(850, 100, 60, 20, rose, 1000)).toEqual([956, 100]);
    expect(besideRose(850, 100, 100, 20, rose, 1000)).toEqual([744, 100]);
  });
});
