// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Appearance } from "@/app/_shared/lib/api/endpoints/appearance";
import { DEFAULT_PROFILE } from "./guest-profile";

const api = vi.hoisted(() => ({
  fetchAppearance: vi.fn(),
  changeAppearance: vi.fn(),
  sendImage: vi.fn(),
  fetchImage: vi.fn(),
}));

vi.mock("@/app/_shared/lib/api/endpoints/appearance", () => api);

type Store = typeof import("./profile-store");

const EMAIL = "ana@email.com";
const IMAGE = new Blob(["webp"], { type: "image/webp" });
const NOTHING: Appearance = { avatar: null, cover: null, phrase: "" };

let store: Store;
let urls = 0;

/* Uma promessa que o teste resolve na hora que quiser (a rede "atrasada"). */
function later<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(async () => {
  vi.resetModules();
  urls = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++urls}`);
  URL.revokeObjectURL = vi.fn();
  api.fetchAppearance.mockResolvedValue({ ok: true, appearance: NOTHING });
  api.changeAppearance.mockResolvedValue({ ok: true });
  api.sendImage.mockResolvedValue({ ok: true });
  api.fetchImage.mockResolvedValue(IMAGE);
  store = await import("./profile-store");
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  localStorage.clear();
});

describe("loadProfile", () => {
  it("antes de a API responder, o padrão", () => {
    void store.loadProfile(EMAIL);
    expect(store.readProfile(EMAIL)).toEqual(DEFAULT_PROFILE);
  });

  it("aplica o que a conta tem e lê a foto enviada", async () => {
    api.fetchAppearance.mockResolvedValue({
      ok: true,
      appearance: { avatar: { uploadedAt: "2026-12-04T21:30:00Z" }, cover: { preset: "main-pool" }, phrase: "Mar" },
    });

    await store.loadProfile(EMAIL);

    expect(api.fetchImage).toHaveBeenCalledWith("avatar");
    expect(store.readProfile(EMAIL)).toEqual({
      phrase: "Mar",
      cover: { kind: "photo", id: "main-pool" },
      avatar: { kind: "upload", src: "blob:1" },
    });
  });

  it("o header e o painel pedindo juntos fazem uma leitura só", async () => {
    await Promise.all([store.loadProfile(EMAIL), store.loadProfile(EMAIL)]);
    await store.loadProfile(EMAIL);

    expect(api.fetchAppearance).toHaveBeenCalledTimes(1);
  });

  it("uma leitura que falhou tenta de novo na próxima vez", async () => {
    api.fetchAppearance.mockResolvedValueOnce({ ok: false });

    await store.loadProfile(EMAIL);
    await store.loadProfile(EMAIL);

    expect(api.fetchAppearance).toHaveBeenCalledTimes(2);
  });

  it("outra conta não vê o perfil da anterior", async () => {
    api.fetchAppearance.mockResolvedValueOnce({ ok: true, appearance: { ...NOTHING, phrase: "Ana" } });
    await store.loadProfile(EMAIL);

    void store.loadProfile("bia@email.com");

    expect(store.readProfile("bia@email.com")).toEqual(DEFAULT_PROFILE);
    expect(store.readProfile(EMAIL)).toEqual(DEFAULT_PROFILE);
  });

  it("uma leitura atrasada não apaga a escolha feita enquanto isso", async () => {
    const slow = later<{ ok: true; appearance: Appearance }>();
    api.fetchAppearance.mockReturnValue(slow.promise);

    const loading = store.loadProfile(EMAIL);
    await store.saveProfile(EMAIL, { avatar: { kind: "icon", id: "moon" } });
    slow.resolve({ ok: true, appearance: NOTHING });
    await loading;

    expect(store.readProfile(EMAIL).avatar).toEqual({ kind: "icon", id: "moon" });
  });

  it("apaga o perfil antigo do localStorage, e só ele", async () => {
    localStorage.setItem("profile:abc", "{}");
    localStorage.setItem("settings", "{}");

    await store.loadProfile(EMAIL);

    expect(localStorage.getItem("profile:abc")).toBeNull();
    expect(localStorage.getItem("settings")).toBe("{}");
  });
});

describe("saveProfile", () => {
  beforeEach(async () => {
    await store.loadProfile(EMAIL);
  });

  it("mostra a mudança na hora, antes de a API responder", async () => {
    const slow = later<{ ok: true }>();
    api.changeAppearance.mockReturnValue(slow.promise);
    const listener = vi.fn();
    store.subscribeProfile(listener);

    const saving = store.saveProfile(EMAIL, { avatar: { kind: "icon", id: "moon" } });

    expect(store.readProfile(EMAIL).avatar).toEqual({ kind: "icon", id: "moon" });
    expect(listener).toHaveBeenCalled();
    slow.resolve({ ok: true });
    expect(await saving).toBeNull();
    expect(api.changeAppearance).toHaveBeenCalledWith({ avatar: "moon" });
  });

  it("a API recusou: volta ao que era e avisa antes", async () => {
    api.changeAppearance.mockResolvedValue({ ok: false });
    const beforeRevert = vi.fn(() => {
      expect(store.readProfile(EMAIL).cover).toEqual({ kind: "photo", id: "main-pool" });
    });

    const failure = await store.saveProfile(EMAIL, { cover: { kind: "photo", id: "main-pool" } }, beforeRevert);

    expect(failure).toBe("failed");
    expect(beforeRevert).toHaveBeenCalledTimes(1);
    expect(store.readProfile(EMAIL).cover).toEqual({ kind: "auto" });
  });

  it("uma recusa atrasada não desfaz uma escolha mais nova", async () => {
    const slow = later<{ ok: false }>();
    api.changeAppearance.mockReturnValueOnce(slow.promise);

    const first = store.saveProfile(EMAIL, { avatar: { kind: "icon", id: "moon" } });
    await store.saveProfile(EMAIL, { avatar: { kind: "icon", id: "orion" } });
    slow.resolve({ ok: false });
    await first;

    expect(store.readProfile(EMAIL).avatar).toEqual({ kind: "icon", id: "orion" });
  });

  it("a foto enviada aparece pelos próprios bytes e sobe num PUT", async () => {
    const failure = await store.saveProfile(EMAIL, { cover: { kind: "upload", image: IMAGE } });

    expect(failure).toBeNull();
    expect(URL.createObjectURL).toHaveBeenCalledWith(IMAGE);
    expect(api.sendImage).toHaveBeenCalledWith("cover", IMAGE);
    expect(api.changeAppearance).not.toHaveBeenCalled();
    expect(store.readProfile(EMAIL).cover).toEqual({ kind: "upload", src: "blob:1" });
  });

  it("uma foto recusada volta atrás, diz o motivo e solta o endereço", async () => {
    vi.useFakeTimers();
    api.sendImage.mockResolvedValue({ ok: false, failure: "too-large" });

    const failure = await store.saveProfile(EMAIL, { avatar: { kind: "upload", image: IMAGE } });
    vi.runAllTimers();

    expect(failure).toBe("too-large");
    expect(store.readProfile(EMAIL).avatar).toEqual({ kind: "initials" });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  });

  it("trocar a foto enviada por outra solta o endereço da antiga", async () => {
    vi.useFakeTimers();
    await store.saveProfile(EMAIL, { avatar: { kind: "upload", image: IMAGE } });
    await store.saveProfile(EMAIL, { avatar: { kind: "icon", id: "moon" } });
    vi.runAllTimers();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  });

  it("sem a conta lida, não salva", async () => {
    expect(await store.saveProfile("bia@email.com", { phrase: "Oi" })).toBe("failed");
    expect(api.changeAppearance).not.toHaveBeenCalled();
  });
});
