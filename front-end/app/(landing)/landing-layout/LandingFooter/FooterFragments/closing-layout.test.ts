// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { PLACES } from "@/app/_shared/lib/data/places";
import {
  closingPaths,
  closingPose,
  measureClosing,
  type ClosingShape,
  type ClosingState,
} from "./closing-layout";

/* Telas de verdade: computador, notebook, tablet em pé e deitado, celulares. */
const SCREENS = [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [320, 568],
] as const;

const SHAPES: ClosingShape[] = ["helix", "shell"];

/* Alguns pontos do giro: parado, um pouco, meia volta e várias voltas. */
const TWISTS = [0, 0.8, Math.PI, 7.3];

/* A altura da frase acima da hélice, como a cena mede (uma linha grande). */
const MESSAGE = 80;

function onScreen(width: number, height: number) {
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
  return measureClosing(MESSAGE);
}

function poses(shape: ClosingShape, width: number, height: number, state: ClosingState) {
  const frame = onScreen(width, height);
  return PLACES.map((_, order) => closingPose(shape, order, frame, state));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("closing-layout", () => {
  describe.each(SHAPES)("%s montada", (shape) => {
    it.each(SCREENS)("em %i × %i, nenhum fragmento sai da tela", (width, height) => {
      for (const twist of TWISTS) {
        for (const pose of poses(shape, width, height, { build: 1, twist })) {
          expect(pose.x - pose.w / 2).toBeGreaterThanOrEqual(0);
          expect(pose.x + pose.w / 2).toBeLessThanOrEqual(width);
          expect(pose.y - pose.h / 2).toBeGreaterThanOrEqual(0);
          expect(pose.y + pose.h / 2).toBeLessThanOrEqual(height);
          expect(pose.opacity).toBe(1);
        }
      }
    });
  });

  it("as duas formas têm um fragmento por lugar, todos com pose válida", () => {
    for (const shape of SHAPES) {
      const all = poses(shape, 1280, 720, { build: 1, twist: 0 });
      expect(all).toHaveLength(PLACES.length);
      for (const pose of all) {
        for (const value of [pose.x, pose.y, pose.w, pose.h, pose.rot, pose.opacity, pose.z]) {
          expect(Number.isFinite(value)).toBe(true);
        }
      }
    }
  });

  it("antes de montar, nenhum fragmento aparece", () => {
    for (const shape of SHAPES) {
      for (const pose of poses(shape, 1280, 720, { build: 0, twist: 0 })) {
        expect(pose.opacity).toBe(0);
      }
    }
  });

  it("é determinística: a mesma tela e o mesmo estado dão as mesmas poses e linhas", () => {
    for (const shape of SHAPES) {
      const state = { build: 0.7, twist: 2.1 };
      expect(poses(shape, 1440, 900, state)).toEqual(poses(shape, 1440, 900, state));

      const frame = onScreen(390, 844);
      expect(closingPaths(shape, frame, state)).toEqual(closingPaths(shape, onScreen(390, 844), state));
    }
  });
});
