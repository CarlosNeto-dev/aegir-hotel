import { describe, expect, it } from "vitest";
import { nextInDirection, type Box } from "./spatial-nav";

const box = (left: number, top: number, width = 100, height = 40): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

/* O painel à esquerda (quatro linhas) e, à direita, duas gavetas. */
const suite = box(0, 0, 300);
const checkIn = box(0, 60, 300);
const checkOut = box(0, 120, 300);
const guests = box(0, 180, 300);
const drawerA = box(800, 0);
const drawerB = box(800, 120);
const ALL = [suite, checkIn, checkOut, guests, drawerA, drawerB];

describe("nextInDirection", () => {
  it("▼ e ▲ andam pelas linhas do painel, na ordem", () => {
    expect(nextInDirection(suite, ALL, "down")).toBe(1);
    expect(nextInDirection(checkOut, ALL, "down")).toBe(3);
    expect(nextInDirection(checkOut, ALL, "up")).toBe(1);
  });

  it("▶ vai para o que está à direita mais perto na mesma altura", () => {
    expect(nextInDirection(suite, ALL, "right")).toBe(4);
    expect(nextInDirection(checkOut, ALL, "right")).toBe(5);
  });

  it("◀ volta para o painel, na linha da mesma altura", () => {
    expect(nextInDirection(drawerB, ALL, "left")).toBe(2);
  });

  it("sem nada naquela direção, devolve -1", () => {
    expect(nextInDirection(suite, ALL, "up")).toBe(-1);
    expect(nextInDirection(suite, ALL, "left")).toBe(-1);
    expect(nextInDirection(drawerA, ALL, "right")).toBe(-1);
  });

  it("um botão pequeno fora do centro, logo embaixo da linha, ganha da pílula mais longe", () => {
    const checkOutRow = box(85, 400, 510, 100);
    const minus = box(435, 528, 45, 46);
    const plus = box(535, 528, 45, 46);
    const pill = box(85, 683, 510, 64);
    const panel = [checkOutRow, minus, plus, pill];

    expect(nextInDirection(checkOutRow, panel, "down")).toBe(1);
    expect(nextInDirection(pill, panel, "up")).toBe(1);
    expect(nextInDirection(minus, panel, "right")).toBe(2);
    expect(nextInDirection(plus, panel, "down")).toBe(3);
  });

  it("ignora o próprio ponto de partida", () => {
    expect(nextInDirection(guests, [guests], "down")).toBe(-1);
  });
});
