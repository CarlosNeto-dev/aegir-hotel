import { describe, expect, it } from "vitest";
import { checkUpload, fitSize, UPLOAD_MAX_BYTES } from "./photo-upload";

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
