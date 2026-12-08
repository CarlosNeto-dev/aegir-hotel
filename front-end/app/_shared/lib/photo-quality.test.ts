import { describe, expect, it } from "vitest";
import {
  densityFactor,
  islandMapSrc,
  optimizedUrl,
  PHOTO_QUALITY,
  photoSizes,
  scaleSizes,
} from "./photo-quality";

describe("PHOTO_QUALITY", () => {
  it("Leve comprime mais, Médio fica no padrão do Next e Pesado guarda mais detalhe", () => {
    expect(PHOTO_QUALITY).toEqual({ light: 50, medium: 75, heavy: 80 });
  });
});

describe("densityFactor", () => {
  it("Leve para em 1,5x: numa tela de 3x pede a metade", () => {
    expect(densityFactor("light", 3)).toBe(0.5);
    expect(densityFactor("light", 1.5)).toBe(1);
    expect(densityFactor("light", 1)).toBe(1);
  });

  it("Médio para em 2x: numa tela de 3x pede dois terços", () => {
    expect(densityFactor("medium", 3)).toBeCloseTo(2 / 3);
    expect(densityFactor("medium", 2)).toBe(1);
    expect(densityFactor("medium", 1)).toBe(1);
  });

  it("Pesado segue a densidade da tela", () => {
    expect(densityFactor("heavy", 3)).toBe(1);
    expect(densityFactor("heavy", 4)).toBe(1);
  });

  it("uma densidade sem sentido não encolhe nada", () => {
    expect(densityFactor("light", 0)).toBe(1);
    expect(densityFactor("light", Number.NaN)).toBe(1);
  });
});

describe("scaleSizes", () => {
  it("com fator 1, o sizes fica igual", () => {
    expect(scaleSizes("(min-width: 900px) 48vw, 92vw", 1)).toBe("(min-width: 900px) 48vw, 92vw");
  });

  it("encolhe cada largura e mantém as condições", () => {
    expect(scaleSizes("(min-width: 900px) 48vw, 92vw", 0.5)).toBe(
      "(min-width: 900px) calc(48vw * 0.5), calc(92vw * 0.5)",
    );
  });

  it("aceita uma largura só, em rem, e arredonda o fator", () => {
    expect(scaleSizes("7rem", 1 / 3)).toBe("calc(7rem * 0.3333)");
  });

  it("um fator que arredonda para 1 (densidade 1.0000000149) não embrulha nada em calc()", () => {
    expect(scaleSizes("(min-width: 900px) 48vw, 92vw", 1 / 1.0000000149)).toBe("(min-width: 900px) 48vw, 92vw");
  });

  it("uma entrada que é só uma condição fica como está", () => {
    expect(scaleSizes("(min-width: 900px), 92vw", 0.5)).toBe("(min-width: 900px), calc(92vw * 0.5)");
  });

  it("uma largura que já é calc() entra inteira", () => {
    expect(scaleSizes("(min-width: 1100px) calc(100vw - 4rem), 90vw", 0.5)).toBe(
      "(min-width: 1100px) calc(calc(100vw - 4rem) * 0.5), calc(90vw * 0.5)",
    );
  });
});

describe("photoSizes", () => {
  it("junta o nível e a densidade da tela", () => {
    expect(photoSizes("92vw", "light", 3)).toBe("calc(92vw * 0.5)");
    expect(photoSizes("92vw", "medium", 2)).toBe("92vw");
    expect(photoSizes("92vw", "heavy", 3)).toBe("92vw");
  });
});

describe("optimizedUrl", () => {
  it("monta o endereço do otimizador do Next", () => {
    expect(optimizedUrl("/photos/map-milos-light.webp", 2048, 50)).toBe(
      "/_next/image?url=%2Fphotos%2Fmap-milos-light.webp&w=2048&q=50",
    );
  });
});

describe("islandMapSrc", () => {
  it("fora do celular, Leve usa o mapa de 2048 px; Médio e Pesado, o arquivo inteiro", () => {
    expect(islandMapSrc("map-milos-dark", "light", false)).toBe(
      "/_next/image?url=%2Fphotos%2Fmap-milos-dark.webp&w=2048&q=50",
    );
    expect(islandMapSrc("map-milos-dark", "medium", false)).toBe("/photos/map-milos-dark.webp");
    expect(islandMapSrc("map-milos-dark", "heavy", false)).toBe("/photos/map-milos-dark.webp");
  });

  it("no celular, os três níveis usam o mapa de 2048 px, cada um na sua qualidade", () => {
    expect(islandMapSrc("map-milos-light", "light", true)).toBe(
      "/_next/image?url=%2Fphotos%2Fmap-milos-light.webp&w=2048&q=50",
    );
    expect(islandMapSrc("map-milos-light", "medium", true)).toBe(
      "/_next/image?url=%2Fphotos%2Fmap-milos-light.webp&w=2048&q=75",
    );
    expect(islandMapSrc("map-milos-light", "heavy", true)).toBe(
      "/_next/image?url=%2Fphotos%2Fmap-milos-light.webp&w=2048&q=80",
    );
  });
});
