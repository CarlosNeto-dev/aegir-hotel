import { afterEach, describe, expect, it, vi } from "vitest";

const { get, patch, put } = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), put: vi.fn() }));

vi.mock("../core/client", () => ({
  client: { GET: get, PATCH: patch, PUT: put },
}));

import {
  changeAppearance,
  fetchAppearance,
  fetchImage,
  sendImage,
  toAppearance,
} from "./appearance";

const API_APPEARANCE = {
  foto_perfil: { imagem_pronta: "serpent", enviada_em: null },
  capa: { imagem_pronta: null, enviada_em: "2026-12-04T21:30:00Z" },
  frase: "De volta a Milos todo verão.",
};

afterEach(() => {
  get.mockReset();
  patch.mockReset();
  put.mockReset();
});

describe("toAppearance", () => {
  it("traduz a imagem pronta, a enviada e a frase", () => {
    expect(toAppearance(API_APPEARANCE)).toEqual({
      avatar: { preset: "serpent" },
      cover: { uploadedAt: "2026-12-04T21:30:00Z" },
      phrase: "De volta a Milos todo verão.",
    });
  });

  it("nulo vira o padrão do site e a frase vazia", () => {
    expect(toAppearance({ foto_perfil: null, capa: null, frase: null })).toEqual({
      avatar: null,
      cover: null,
      phrase: "",
    });
  });
});

describe("fetchAppearance", () => {
  it("devolve a aparência traduzida", async () => {
    get.mockResolvedValue({ data: API_APPEARANCE, response: { status: 200, ok: true } });

    const result = await fetchAppearance();

    expect(get).toHaveBeenCalledWith("/api/aparencia");
    expect(result).toEqual({ ok: true, appearance: toAppearance(API_APPEARANCE) });
  });

  it("sem dados ou sem rede, ok: false", async () => {
    get.mockResolvedValueOnce({ data: undefined, response: { status: 401, ok: false } });
    expect(await fetchAppearance()).toEqual({ ok: false });

    get.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await fetchAppearance()).toEqual({ ok: false });
  });
});

describe("changeAppearance", () => {
  it("manda só os campos dados, e null continua null", async () => {
    patch.mockResolvedValue({ response: { status: 200, ok: true } });

    expect(await changeAppearance({ avatar: "moon", cover: null })).toEqual({ ok: true });
    expect(patch).toHaveBeenCalledWith("/api/aparencia", { body: { foto_perfil: "moon", capa: null } });
  });

  it("uma recusa ou a rede caída viram ok: false", async () => {
    patch.mockResolvedValueOnce({ response: { status: 404, ok: false } });
    expect(await changeAppearance({ cover: "nao-existe" })).toEqual({ ok: false });

    patch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await changeAppearance({ phrase: "Mar" })).toEqual({ ok: false });
  });
});

describe("sendImage", () => {
  const image = new Blob(["webp"], { type: "image/webp" });

  it("manda os bytes crus, com o tipo da foto no Content-Type", async () => {
    put.mockResolvedValue({ response: { status: 200, ok: true } });

    expect(await sendImage("avatar", image)).toEqual({ ok: true });

    const [path, init] = put.mock.calls[0];
    expect(path).toBe("/api/aparencia/foto-perfil");
    expect(init.headers).toEqual({ "Content-Type": "image/webp" });
    expect(init.bodySerializer(init.body)).toBe(image);
  });

  it("a capa vai na rota dela", async () => {
    put.mockResolvedValue({ response: { status: 200, ok: true } });
    await sendImage("cover", image);
    expect(put.mock.calls[0][0]).toBe("/api/aparencia/capa");
  });

  it.each([
    [413, "too-large"],
    [415, "unsupported"],
    [422, "unreadable"],
    [500, "failed"],
  ])("o status %i vira %s", async (status, failure) => {
    put.mockResolvedValue({ response: { status, ok: false } });
    expect(await sendImage("avatar", image)).toEqual({ ok: false, failure });
  });

  it("sem rede, failed", async () => {
    put.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await sendImage("avatar", image)).toEqual({ ok: false, failure: "failed" });
  });
});

describe("fetchImage", () => {
  it("lê a imagem como Blob", async () => {
    const image = new Blob(["webp"], { type: "image/webp" });
    get.mockResolvedValue({ data: image, response: { status: 200, ok: true } });

    expect(await fetchImage("cover")).toBe(image);
    expect(get).toHaveBeenCalledWith("/api/aparencia/capa", { parseAs: "blob" });
  });

  it("sem imagem ou sem rede, null", async () => {
    get.mockResolvedValueOnce({ data: undefined, response: { status: 404, ok: false } });
    expect(await fetchImage("avatar")).toBeNull();

    get.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    expect(await fetchImage("avatar")).toBeNull();
  });
});
