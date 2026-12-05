// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanPhrase,
  DEFAULT_PROFILE,
  isUploadSrc,
  parseProfile,
  PHRASE_MAX,
  profileKey,
  readProfile,
  subscribeProfile,
  writeProfile,
  type GuestProfile,
} from "./guest-profile";

const EMAIL = "ana@email.com";
const PHOTO = "data:image/webp;base64,AAAA";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe("profileKey", () => {
  it("é a mesma para o e-mail com maiúsculas ou espaços", () => {
    expect(profileKey(" Ana@Email.com ")).toBe(profileKey(EMAIL));
  });

  it("muda de uma conta para outra e não guarda o e-mail escrito", () => {
    expect(profileKey("bia@email.com")).not.toBe(profileKey(EMAIL));
    expect(profileKey(EMAIL)).not.toContain("ana");
    expect(profileKey(EMAIL)).toMatch(/^profile:[0-9a-z]+$/);
  });
});

describe("cleanPhrase", () => {
  it("junta espaços repetidos e tira os das pontas", () => {
    expect(cleanPhrase("  Mar   e   sol \n ")).toBe("Mar e sol");
  });

  it("corta no limite", () => {
    expect(cleanPhrase("a".repeat(PHRASE_MAX + 20))).toHaveLength(PHRASE_MAX);
  });
});

describe("isUploadSrc", () => {
  it("aceita só uma imagem embutida nos formatos do site", () => {
    expect(isUploadSrc(PHOTO)).toBe(true);
    expect(isUploadSrc("data:image/jpeg;base64,AAAA")).toBe(true);
  });

  it("recusa endereços, svg e javascript", () => {
    expect(isUploadSrc("https://exemplo.com/foto.webp")).toBe(false);
    expect(isUploadSrc("javascript:alert(1)")).toBe(false);
    expect(isUploadSrc("data:image/svg+xml;base64,AAAA")).toBe(false);
    expect(isUploadSrc(42)).toBe(false);
  });

  it("recusa uma foto grande demais", () => {
    expect(isUploadSrc(`data:image/webp;base64,${"A".repeat(1_600_000)}`)).toBe(false);
  });
});

describe("parseProfile", () => {
  it("sem nada salvo, ou com JSON quebrado, devolve o padrão", () => {
    expect(parseProfile(null)).toEqual(DEFAULT_PROFILE);
    expect(parseProfile("{quebrado")).toEqual(DEFAULT_PROFILE);
    expect(parseProfile("null")).toEqual(DEFAULT_PROFILE);
  });

  it("guarda as partes boas e devolve as ruins ao padrão", () => {
    const raw = JSON.stringify({
      phrase: "  Sempre   no mar ",
      cover: { kind: "photo", id: "nao-existe" },
      avatar: { kind: "icon", id: "wave" },
    });

    expect(parseProfile(raw)).toEqual({
      phrase: "Sempre no mar",
      cover: { kind: "auto" },
      avatar: { kind: "icon", id: "wave" },
    });
  });

  it("nunca aceita um endereço qualquer como foto enviada", () => {
    const raw = JSON.stringify({
      cover: { kind: "upload", src: "https://exemplo.com/x.png" },
      avatar: { kind: "upload", src: "javascript:alert(1)" },
    });

    const profile = parseProfile(raw);
    expect(profile.cover).toEqual({ kind: "auto" });
    expect(profile.avatar).toEqual({ kind: "initials" });
  });
});

describe("readProfile e writeProfile", () => {
  it("lê o padrão para quem nunca mexeu no perfil", () => {
    expect(readProfile(EMAIL)).toEqual(DEFAULT_PROFILE);
  });

  it("grava e lê de volta, com a frase limpa", () => {
    const profile: GuestProfile = {
      phrase: " Olá   Milos ",
      cover: { kind: "photo", id: "main-pool" },
      avatar: { kind: "upload", src: PHOTO },
    };

    expect(writeProfile(EMAIL, profile)).toBe(true);
    expect(readProfile(EMAIL)).toEqual({ ...profile, phrase: "Olá Milos" });
  });

  it("cada conta tem o seu perfil", () => {
    writeProfile(EMAIL, { ...DEFAULT_PROFILE, phrase: "Ana" });
    expect(readProfile("bia@email.com")).toEqual(DEFAULT_PROFILE);
  });

  it("devolve o mesmo objeto enquanto nada mudou", () => {
    writeProfile(EMAIL, { ...DEFAULT_PROFILE, phrase: "Ana" });
    expect(readProfile(EMAIL)).toBe(readProfile(EMAIL));
  });

  it("devolve false quando o navegador recusa gravar", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("cheio", "QuotaExceededError");
    });

    expect(writeProfile(EMAIL, DEFAULT_PROFILE)).toBe(false);
  });

  it("lê o padrão quando o navegador não deixa ler", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("negado", "SecurityError");
    });

    expect(readProfile(EMAIL)).toEqual(DEFAULT_PROFILE);
  });
});

describe("subscribeProfile", () => {
  it("avisa quando o perfil é gravado e para de avisar ao sair", () => {
    const listener = vi.fn();
    const stop = subscribeProfile(listener);

    writeProfile(EMAIL, DEFAULT_PROFILE);
    expect(listener).toHaveBeenCalledTimes(1);

    stop();
    writeProfile(EMAIL, DEFAULT_PROFILE);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("avisa quando outra aba muda o armazenamento", () => {
    const listener = vi.fn();
    const stop = subscribeProfile(listener);

    window.dispatchEvent(new StorageEvent("storage"));
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
  });
});
