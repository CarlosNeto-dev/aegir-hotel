import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DAY_END, DAY_MOMENTS, DAY_START, formatHour } from "./day-moments";
import { ISLAND, SPOTS } from "./island";
import { PHOTOS } from "./photos";
import { PLACE_NOTES } from "./place-notes";
import {
  HOTEL,
  JOURNEY_PLACES,
  PLACES,
  RING_PLACES,
  formatPrice,
  getPlace,
  photoSrc,
  shardPath,
  thumbSrc,
  type PlaceId,
} from "./places";
import { SUITE_DETAILS } from "./suite-details";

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
    ...SUITE_DETAILS.flatMap(({ photos }) => photos.map(({ img }) => img)),
    ...SPOTS.map(({ photo }) => photo),
    ISLAND.map.light,
    ISLAND.map.dark,
  ]),
];

/* O que o site nunca pode dizer: o hotel antigo e a moeda antiga. */
const FORBIDDEN = /Bahia|Salvador|Restaurante Sal|Spa Água|fictíci|€|EUR\b/;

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
    expect(formatPrice(8700)).toBe("R$ 8.700");
    expect(formatPrice(0)).toBe("R$ 0");
  });

  it("mostra os centavos só quando o valor os tem", () => {
    expect(formatPrice(8700.5)).toBe("R$ 8.700,50");
    expect(formatPrice(99.99)).toBe("R$ 99,99");
  });

  it("um valor que não é número escreve um traço, nunca 'R$ NaN'", () => {
    expect(formatPrice(Number.NaN)).toBe("—");
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe("—");
  });

  it("escreve a hora com dois dígitos, e os minutos quando há", () => {
    expect(formatHour(8)).toBe("08h");
    expect(formatHour(21)).toBe("21h");
    expect(formatHour(19.5)).toBe("19h30");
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

  it("separam a jornada e o anel", () => {
    expect(JOURNEY_PLACES.map(({ id }) => id)).not.toContain("hotel");
    expect(RING_PLACES.map(({ id }) => id)).toEqual(["hotel", ...JOURNEY_PLACES.map(({ id }) => id)]);
  });

  it("incluem um lugar por tipo de acomodação com detalhes, na mesma ordem", () => {
    const suites = PLACES.filter(({ group }) => group === "suite").map(({ id }) => id);

    expect(suites).toEqual(SUITE_DETAILS.map(({ code }) => code));
  });

  it("têm uma linha prática cada um", () => {
    PLACES.forEach(({ id }) => expect(PLACE_NOTES[id], id).toBeTruthy());
  });

  it("não falam do hotel antigo nem de euro", () => {
    const text = JSON.stringify([PLACES, PHOTOS, DAY_MOMENTS, PLACE_NOTES]);

    expect(text).not.toMatch(FORBIDDEN);
  });
});

describe("os momentos do dia", () => {
  it("apontam para lugares que existem", () => {
    const ids = PLACES.map(({ id }) => id as string);

    DAY_MOMENTS.forEach(({ placeId }) => expect(ids).toContain(placeId));
  });

  it("vão em ordem, do começo ao fim do dia", () => {
    const hours = DAY_MOMENTS.map(({ hour }) => hour);

    expect(hours).toEqual([...hours].sort((a, b) => a - b));
    expect(hours[0]).toBe(DAY_START);
    expect(hours.at(-1)).toBe(DAY_END);
  });
});

describe("a galeria", () => {
  it("mostra cada foto uma vez, sempre de um lugar que existe", () => {
    const files = PHOTOS.map(({ file }) => file);
    const ids = PLACES.map(({ id }) => id as string);

    expect(new Set(files).size).toBe(files.length);
    PHOTOS.forEach(({ placeId }) => expect(ids).toContain(placeId));
  });
});

describe("as fotos usadas nos dados existem", () => {
  it.each(USED_PHOTOS)("%s.webp, com a miniatura", (photo) => {
    expect(existsSync(`${PUBLIC_DIR}/photos/${photo}.webp`)).toBe(true);
    expect(existsSync(`${PUBLIC_DIR}/photos/thumbs/${photo}.webp`)).toBe(true);
  });
});
