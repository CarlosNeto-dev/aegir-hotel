import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { tvChapters, type TvCatalog } from "./tv-chapters";

const PUBLIC_DIR = fileURLToPath(new URL("../../../public", import.meta.url));

const TYPES: AccommodationType[] = ["a", "b", "c", "d"].map((code, index) => ({
  id: code,
  code,
  name: `Tipo ${code}`,
  description: "",
  capacity: index + 2,
  nightlyRate: 1000 * (index + 1),
  photoUrl: `https://fotos.example/${code}.webp`,
  amenities: ["wifi", "varanda", "banheira", "sala", "terraco"].map((amenity) => ({
    code: amenity,
    name: amenity,
  })),
}));

const LOADING: TvCatalog = { data: null, error: false, loading: true };
const READY: TvCatalog = { data: TYPES, error: false, loading: false };
const FAILED: TvCatalog = { data: null, error: true, loading: false };

const chapter = (catalog: TvCatalog, id: string) =>
  tvChapters(catalog).find((item) => item.id === id);

describe("tvChapters", () => {
  it.each([LOADING, READY, FAILED])("tem ids únicos, e cada capítulo tem itens", (catalog) => {
    const chapters = tvChapters(catalog);
    const ids = chapters.map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
    chapters.forEach(({ items }) => {
      const itemIds = items.map(({ id }) => id);
      expect(items.length).toBeGreaterThan(0);
      expect(new Set(itemIds).size).toBe(itemIds.length);
    });
  });

  it("tem os sete capítulos, na ordem da landing comum, com A ilha antes da Galeria", () => {
    expect(tvChapters(READY).map(({ id }) => id)).toEqual([
      "abertura",
      "percurso",
      "suites",
      "dia",
      "ilha",
      "galeria",
      "info",
    ]);
  });

  it("só A ilha troca a foto do cartão pelo mapa", () => {
    const maps = tvChapters(READY).filter(({ visual }) => visual === "map");

    expect(maps.map(({ id }) => id)).toEqual(["ilha"]);
  });

  it("mostra um item por tipo de acomodação, na ordem da API", () => {
    const items = chapter(READY, "suites")?.items ?? [];

    expect(items.map(({ id }) => id)).toEqual(["a", "b", "c", "d"]);
    expect(items[0]).toMatchObject({
      kicker: "R$ 1.000 por noite",
      src: "https://fotos.example/a.webp",
      facts: [["Hóspedes", "2"]],
    });
    expect(items[0].highlights).toHaveLength(4);
  });

  it("sem tipos, mostra um aviso em Onde dormir", () => {
    expect(chapter(LOADING, "suites")?.items[0].text).toMatch(/Carregando/);
    expect(chapter(FAILED, "suites")?.items[0].text).toMatch(/Não foi possível/);
  });

  it("não tem capítulo de reserva: Informações só traz a parte prática, sem os tipos", () => {
    expect(chapter(READY, "reserva")).toBeUndefined();
    expect(chapter(READY, "info")?.items.map(({ id }) => id)).not.toContain("a");
  });

  it("nenhuma linha de rodapé repete um número que já está na página", () => {
    const hours = (text: string): readonly string[] => text.toLowerCase().match(/\b\d{1,2}h\d{0,2}\b/g) ?? [];
    const pages = tvChapters(READY)
      .filter(({ id }) => id !== "ilha")
      .flatMap(({ items }) => items);

    pages.forEach(({ id, note, facts = [] }) => {
      note?.split(" · ").forEach((part) => {
        facts.forEach(([, value]) => {
          const factHours = hours(value);
          expect(part.toLowerCase(), id).not.toContain(value.toLowerCase());
          const all = hours(part).length > 0 && hours(part).every((hour) => factHours.includes(hour));
          expect(all, `${id}: "${part}" repete "${value}"`).toBe(false);
        });
      });
    });
  });

  it("guarda a linha de rodapé que traz algo novo, e tira a que repete", () => {
    const opening = chapter(READY, "abertura")?.items ?? [];

    expect(opening.find(({ id }) => id === "hotel")?.note).toMatch(/Aberto o ano todo/);
    expect(opening.find(({ id }) => id === "beach-club")?.note).toBeUndefined();
  });

  it("só usa fotos locais que existem em public/photos", () => {
    const local = tvChapters(LOADING)
      .flatMap((item) => [item.src, ...item.items.map(({ src }) => src)])
      .filter((src) => src.startsWith("/"));

    local.forEach((src) => {
      expect(existsSync(`${PUBLIC_DIR}${src}`), src).toBe(true);
    });
  });
});
