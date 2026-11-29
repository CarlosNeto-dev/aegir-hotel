import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DAY_END, DAY_MOMENTS, DAY_START, formatHour } from "./day-moments";
import { PHOTOS } from "./photos";
import {
  HOTEL,
  JOURNEY_PLACES,
  PLACES,
  RING_PLACES,
  SUITES,
  formatPrice,
  getPlace,
  photoSrc,
  shardPath,
  thumbSrc,
  type PlaceId,
} from "./places";

const PUBLIC_DIR = fileURLToPath(
  new URL("../../../../public", import.meta.url),
);

/*
 * Cada nome de foto usado nos dados. Uma foto renomeada ou apagada hoje só
 * aparece como imagem quebrada no navegador; aqui ela vira um teste vermelho.
 */
const USED_PHOTOS = [
  ...new Set([
    ...PLACES.map(({ photo }) => photo),
    ...PHOTOS.map(({ file }) => file),
    ...DAY_MOMENTS.map(({ photo }) => photo),
  ]),
];

describe("caminhos e formatos", () => {
  it("monta o endereço da foto e da miniatura", () => {
    expect(photoSrc("lobby")).toBe("/photos/lobby.webp");
    expect(thumbSrc("lobby")).toBe("/photos/thumbs/lobby.webp");
  });

  it("transforma o recorte em pontos do clip-path", () => {
    expect(shardPath([[0, 0], [100, 50]])).toBe("0% 0%, 100% 50%");
  });

  it("escreve o preço no formato brasileiro", () => {
    expect(formatPrice(1280)).toBe("R$ 1.280");
  });

  it("escreve a hora com dois dígitos", () => {
    expect(formatHour(8)).toBe("08h");
    expect(formatHour(20)).toBe("20h");
  });
});

describe("os lugares", () => {
  it("têm ids únicos", () => {
    const ids = PLACES.map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("voltam ao hotel quando o id não existe", () => {
    expect(getPlace("nenhum" as PlaceId)).toBe(HOTEL);
  });

  it("separam a jornada, o anel e as suítes", () => {
    expect(JOURNEY_PLACES.map(({ id }) => id)).not.toContain("hotel");
    expect(RING_PLACES.map(({ id }) => id)).toContain("hotel");
    expect(SUITES.length).toBeGreaterThan(0);
    SUITES.forEach((suite) => expect(suite.group).toBe("suite"));
  });
});

describe("os momentos do dia", () => {
  it("apontam para lugares que existem", () => {
    const ids = PLACES.map(({ id }) => id as string);

    DAY_MOMENTS.forEach(({ placeId }) => expect(ids).toContain(placeId));
  });

  it("ficam entre o começo e o fim do dia", () => {
    DAY_MOMENTS.forEach(({ hour }) => {
      expect(hour).toBeGreaterThanOrEqual(DAY_START);
      expect(hour).toBeLessThanOrEqual(DAY_END);
    });
  });
});

describe("as fotos usadas nos dados existem", () => {
  it.each(USED_PHOTOS)("%s.webp, com a miniatura", (photo) => {
    expect(existsSync(`${PUBLIC_DIR}/photos/${photo}.webp`)).toBe(true);
    expect(existsSync(`${PUBLIC_DIR}/photos/thumbs/${photo}.webp`)).toBe(true);
  });
});
