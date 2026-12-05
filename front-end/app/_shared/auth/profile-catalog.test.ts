import { describe, expect, it } from "vitest";
import {
  AUTO_COVER,
  COVER_PHOTOS,
  iconFamily,
  iconLabel,
  isCoverPhotoId,
  isProfileIconId,
  LINE_ICONS,
  SKY_ICONS,
} from "./profile-catalog";

describe("profile-catalog", () => {
  it("tem 12 ícones de traço e 8 do céu, para as grades de 4 colunas", () => {
    expect(LINE_ICONS).toHaveLength(12);
    expect(SKY_ICONS).toHaveLength(8);
  });

  it("nunca repete um id entre as duas famílias", () => {
    const ids = [...LINE_ICONS, ...SKY_ICONS].map((icon) => icon.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("dá o nome e a família de cada ícone", () => {
    expect(iconLabel("serpent")).toBe("Jörmungandr");
    expect(iconFamily("serpent")).toBe("line");
    expect(iconLabel("orion")).toBe("Órion");
    expect(iconFamily("orion")).toBe("sky");
  });

  it("aceita só ids de ícone que existem", () => {
    expect(isProfileIconId("wave")).toBe(true);
    expect(isProfileIconId("dragon")).toBe(false);
    expect(isProfileIconId(3)).toBe(false);
  });

  it("tem 7 capas, sem repetir, e nenhuma é a automática", () => {
    const ids = COVER_PHOTOS.map((photo) => photo.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(isCoverPhotoId(AUTO_COVER.light)).toBe(false);
    expect(isCoverPhotoId(AUTO_COVER.dark)).toBe(false);
  });

  it("aceita só ids de capa que existem", () => {
    expect(isCoverPhotoId("main-pool")).toBe(true);
    expect(isCoverPhotoId("../secret")).toBe(false);
    expect(isCoverPhotoId(null)).toBe(false);
  });
});
