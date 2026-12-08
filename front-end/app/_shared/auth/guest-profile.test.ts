import { describe, expect, it } from "vitest";
import {
  cleanPhrase,
  DEFAULT_PROFILE,
  PHRASE_MAX,
  toAppearanceChange,
  toProfile,
} from "./guest-profile";

const IMAGE = new Blob(["webp"], { type: "image/webp" });

describe("cleanPhrase", () => {
  it("junta espaços repetidos e tira os das pontas", () => {
    expect(cleanPhrase("  Mar   e   sol \n ")).toBe("Mar e sol");
  });

  it("corta no limite", () => {
    expect(cleanPhrase("a".repeat(PHRASE_MAX + 20))).toHaveLength(PHRASE_MAX);
  });
});

describe("toProfile", () => {
  it("sem nada escolhido, o padrão", () => {
    expect(toProfile({ avatar: null, cover: null, phrase: "" }, {})).toEqual(DEFAULT_PROFILE);
  });

  it("as escolhas do Aegir viram o ícone e a foto", () => {
    const profile = toProfile(
      { avatar: { preset: "orion" }, cover: { preset: "main-pool" }, phrase: " Olá   Milos " },
      {},
    );

    expect(profile).toEqual({
      phrase: "Olá Milos",
      cover: { kind: "photo", id: "main-pool" },
      avatar: { kind: "icon", id: "orion" },
    });
  });

  it("um código que o site não conhece volta ao padrão", () => {
    const profile = toProfile(
      { avatar: { preset: "nao-existe" }, cover: { preset: "orion" }, phrase: "" },
      {},
    );

    expect(profile.avatar).toEqual({ kind: "initials" });
    expect(profile.cover).toEqual({ kind: "auto" });
  });

  it("a foto enviada usa o endereço já lido", () => {
    const sent = { uploadedAt: "2026-12-04T21:30:00Z" };
    const profile = toProfile(
      { avatar: sent, cover: sent, phrase: "" },
      { avatar: "blob:a", cover: "blob:c" },
    );

    expect(profile.avatar).toEqual({ kind: "upload", src: "blob:a" });
    expect(profile.cover).toEqual({ kind: "upload", src: "blob:c" });
  });

  it("uma foto enviada que não deu para ler volta ao padrão", () => {
    const sent = { uploadedAt: "2026-12-04T21:30:00Z" };
    expect(toProfile({ avatar: sent, cover: sent, phrase: "" }, {})).toEqual(DEFAULT_PROFILE);
  });
});

describe("toAppearanceChange", () => {
  it("os padrões viram null e as escolhas viram o código", () => {
    expect(toAppearanceChange({ cover: { kind: "auto" }, avatar: { kind: "icon", id: "moon" } })).toEqual({
      cover: null,
      avatar: "moon",
    });
    expect(toAppearanceChange({ cover: { kind: "photo", id: "main-pool" }, avatar: { kind: "initials" } })).toEqual({
      cover: "main-pool",
      avatar: null,
    });
  });

  it("a frase vai limpa, e vazia apaga", () => {
    expect(toAppearanceChange({ phrase: "  Sempre   no mar " })).toEqual({ phrase: "Sempre no mar" });
    expect(toAppearanceChange({ phrase: "   " })).toEqual({ phrase: null });
  });

  it("as fotos enviadas ficam de fora (vão no PUT)", () => {
    expect(toAppearanceChange({ avatar: { kind: "upload", image: IMAGE } })).toEqual({});
  });
});
