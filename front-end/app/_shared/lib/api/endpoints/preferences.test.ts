import { afterEach, describe, expect, it, vi } from "vitest";

const { get, patch } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));

vi.mock("@/app/_shared/lib/api/core/client", () => ({
  client: { GET: get, PATCH: patch },
}));

import { changePreferences, fetchPreferences, toApiChange, toPreferences } from "./preferences";

const EMPTY = {
  tema: null,
  cursor: null,
  cor_cursor: null,
  efeito_toque: null,
  cor_toque: null,
  foco: null,
  cor_foco: null,
  fonte: null,
  tamanho_texto: null,
  alto_contraste: null,
  foco_reforcado: null,
  rodape: null,
  formato_fotos: null,
};

afterEach(() => {
  get.mockReset();
  patch.mockReset();
});

describe("toPreferences", () => {
  it("troca os nomes da API pelos da tela", () => {
    expect(
      toPreferences({
        tema: "dark",
        cursor: "ring",
        cor_cursor: "sea",
        efeito_toque: "wave",
        cor_toque: "moss",
        foco: "glow",
        cor_foco: "sea",
        fonte: "easy",
        tamanho_texto: "large",
        alto_contraste: true,
        foco_reforcado: false,
        rodape: "shell",
        formato_fotos: "arch",
      }),
    ).toEqual({
      theme: "dark",
      cursor: "ring",
      cursorColor: "sea",
      touch: "wave",
      touchColor: "moss",
      focus: "glow",
      focusColor: "sea",
      font: "easy",
      textSize: "large",
      highContrast: true,
      strongFocus: false,
      footer: "shell",
      photoShape: "arch",
    });
  });

  it("deixa de fora o que a conta ainda não escolheu (null), mas guarda o false", () => {
    expect(toPreferences({ ...EMPTY, fonte: "modern", alto_contraste: false })).toEqual({
      font: "modern",
      highContrast: false,
    });
  });
});

describe("toApiChange", () => {
  it("manda só as chaves presentes, com os nomes da API", () => {
    expect(toApiChange({ theme: "light", strongFocus: true })).toEqual({
      tema: "light",
      foco_reforcado: true,
    });
  });
});

describe("fetchPreferences", () => {
  it("devolve as preferências já traduzidas", async () => {
    get.mockResolvedValue({ data: { ...EMPTY, tema: "dark" }, response: { status: 200 } });

    expect(await fetchPreferences()).toEqual({ ok: true, preferences: { theme: "dark" } });
    expect(get).toHaveBeenCalledWith("/api/preferencias");
  });

  it("falha sem dados (401 sem volta)", async () => {
    get.mockResolvedValue({ error: { detail: "Não autenticado." }, response: { status: 401 } });

    expect(await fetchPreferences()).toEqual({ ok: false });
  });

  it("falha quando a rede cai", async () => {
    get.mockRejectedValue(new TypeError("Failed to fetch"));

    expect(await fetchPreferences()).toEqual({ ok: false });
  });
});

describe("changePreferences", () => {
  it("envia só a mudança e devolve a conta como ficou", async () => {
    patch.mockResolvedValue({
      data: { ...EMPTY, fonte: "easy", tema: "dark" },
      response: { status: 200 },
    });

    expect(await changePreferences({ font: "easy" })).toEqual({
      ok: true,
      preferences: { font: "easy", theme: "dark" },
    });
    expect(patch).toHaveBeenCalledWith("/api/preferencias", { body: { fonte: "easy" } });
  });

  it("falha com 422 ou com a rede caída", async () => {
    patch.mockResolvedValueOnce({ error: { detail: [] }, response: { status: 422 } });
    patch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    expect(await changePreferences({ font: "easy" })).toEqual({ ok: false });
    expect(await changePreferences({ font: "easy" })).toEqual({ ok: false });
  });
});
