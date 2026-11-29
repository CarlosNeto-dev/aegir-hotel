import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TV_CHAPTERS } from "./tv-chapters";

const PHOTOS_DIR = fileURLToPath(
  new URL("../../../public/photos", import.meta.url),
);

describe("TV_CHAPTERS", () => {
  it("tem capítulos com ids únicos", () => {
    const ids = TV_CHAPTERS.map(({ id }) => id);

    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dá a cada capítulo itens com ids únicos", () => {
    TV_CHAPTERS.forEach((chapter) => {
      const ids = chapter.items.map(({ id }) => id);

      expect(chapter.items.length).toBeGreaterThan(0);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  it("só usa fotos que existem em public/photos", () => {
    const photos = TV_CHAPTERS.flatMap((chapter) => [
      chapter.photo,
      ...chapter.items.map(({ photo }) => photo),
    ]);

    photos.forEach((photo) => {
      expect(existsSync(`${PHOTOS_DIR}/${photo}.webp`), photo).toBe(true);
    });
  });
});
