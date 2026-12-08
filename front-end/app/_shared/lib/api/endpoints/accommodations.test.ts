import { afterEach, describe, expect, it, vi } from "vitest";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("@/app/_shared/lib/api/core/client", () => ({
  client: { GET: get },
}));

import { fetchAccommodationTypes, toAccommodationType } from "./accommodations";

const API_TYPE = {
  id: "0b6f6f0e-0000-4000-8000-000000000010",
  nome: "Suíte Duna",
  codigo: "suite-duna",
  descricao: "Vista para as dunas.",
  capacidade: 2,
  diaria_catalogo: "1280.50",
  foto_url: "/photos/suite-dune.webp",
  amenidades: [
    { nome: "Banheira", codigo: "banheira", descricao: "Banheira de imersão." },
  ],
};

afterEach(() => {
  get.mockReset();
});

describe("toAccommodationType", () => {
  it("traduz os campos da API e converte a diária para número", () => {
    expect(toAccommodationType(API_TYPE)).toEqual({
      id: API_TYPE.id,
      code: "suite-duna",
      name: "Suíte Duna",
      description: "Vista para as dunas.",
      capacity: 2,
      nightlyRate: 1280.5,
      photoUrl: "/photos/suite-dune.webp",
      amenities: [{ code: "banheira", name: "Banheira" }],
    });
  });
});

describe("fetchAccommodationTypes", () => {
  it("busca o catálogo e mantém a ordem da API", async () => {
    const second = { ...API_TYPE, id: "x", codigo: "villa", nome: "Villa" };
    get.mockResolvedValue({ data: [API_TYPE, second], response: { status: 200 } });

    const types = await fetchAccommodationTypes();

    expect(get).toHaveBeenCalledWith("/api/catalogo/tipos-acomodacao");
    expect(types.map((type) => type.code)).toEqual(["suite-duna", "villa"]);
  });

  it("devolve lista vazia quando não há tipos cadastrados", async () => {
    get.mockResolvedValue({ data: [], response: { status: 200 } });

    expect(await fetchAccommodationTypes()).toEqual([]);
  });

  it("rejeita quando a API responde sem dados", async () => {
    get.mockResolvedValue({ error: { detail: "x" }, response: { status: 500 } });

    await expect(fetchAccommodationTypes()).rejects.toThrow("500");
  });
});
