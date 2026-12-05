import { describe, expect, it } from "vitest";
import { checkUpload, encodeUnder, fitSize, UPLOAD_MAX_BYTES, type Encode } from "./photo-upload";

describe("checkUpload", () => {
  it("aceita JPG, PNG e WebP até 5 MB", () => {
    expect(checkUpload({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(checkUpload({ type: "image/png", size: UPLOAD_MAX_BYTES })).toBeNull();
    expect(checkUpload({ type: "image/webp", size: 1 })).toBeNull();
  });

  it("recusa outro formato dizendo quais servem", () => {
    expect(checkUpload({ type: "image/gif", size: 1000 })).toBe("Use uma foto em JPG, PNG ou WebP.");
    expect(checkUpload({ type: "image/svg+xml", size: 1000 })).toBe("Use uma foto em JPG, PNG ou WebP.");
  });

  it("recusa uma foto grande demais dizendo o que fazer", () => {
    expect(checkUpload({ type: "image/jpeg", size: UPLOAD_MAX_BYTES + 1 })).toBe(
      "A foto passa de 5 MB. Escolha uma menor.",
    );
  });
});

describe("fitSize", () => {
  it("reduz pelo lado maior sem deformar", () => {
    expect(fitSize(4000, 3000, 960)).toEqual({ width: 960, height: 720 });
    expect(fitSize(3000, 4000, 320)).toEqual({ width: 240, height: 320 });
  });

  it("nunca amplia uma foto pequena", () => {
    expect(fitSize(200, 100, 320)).toEqual({ width: 200, height: 100 });
  });
});

describe("encodeUnder", () => {
  /* Um canvas falso: cada qualidade gera um arquivo daquele tamanho. */
  function fakeCanvas(sizes: Record<number, number>, webp = true): Encode {
    return async (type, quality) => {
      if (type === "image/webp" && !webp) return new Blob(["x"], { type: "image/png" });
      return new Blob([new Uint8Array(sizes[quality] ?? 1)], { type });
    };
  }

  it("fica na melhor qualidade quando já cabe", async () => {
    const blob = await encodeUnder(fakeCanvas({ 0.86: 90 }), 100);
    expect(blob.size).toBe(90);
    expect(blob.type).toBe("image/webp");
  });

  it("baixa a qualidade até caber no limite", async () => {
    const blob = await encodeUnder(fakeCanvas({ 0.86: 300, 0.76: 200, 0.64: 99 }), 100);
    expect(blob.size).toBe(99);
  });

  it("sem WebP no canvas (Safari), grava JPEG", async () => {
    const blob = await encodeUnder(fakeCanvas({ 0.86: 50 }, false), 100);
    expect(blob.type).toBe("image/jpeg");
  });

  it("se nada couber, devolve a mais leve para a API dizer o motivo", async () => {
    const blob = await encodeUnder(fakeCanvas({ 0.86: 400, 0.76: 300, 0.64: 250, 0.5: 200 }), 100);
    expect(blob.size).toBe(200);
  });

  it("um canvas que não grava nada é um erro", async () => {
    await expect(encodeUnder(async () => null, 100)).rejects.toThrow();
  });
});
