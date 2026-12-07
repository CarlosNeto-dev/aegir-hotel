import { describe, expect, it } from "vitest";
import { photoSrc, photoSrcSet, photoThumb } from "./photo-paths";

describe("photoThumb", () => {
  it("troca o endereço de uma foto de public/photos pelo da miniatura", () => {
    expect(photoThumb(photoSrc("suite-cliff-pool"))).toBe("/photos/thumbs/suite-cliff-pool.webp");
  });

  it("um endereço que não é de public/photos fica como veio", () => {
    expect(photoThumb("https://exemplo.com/suite.webp")).toBe("https://exemplo.com/suite.webp");
  });
});

describe("photoSrcSet", () => {
  it("oferece a foto de 1536 px e a HD de 3840 px", () => {
    expect(photoSrcSet(photoSrc("suite-cliff"))).toBe(
      "/photos/suite-cliff.webp 1536w, /photos-hd/suite-cliff.webp 3840w",
    );
  });

  it("usa a largura real da foto que tem 1200 px", () => {
    expect(photoSrcSet(photoSrc("suite-cliff-pool-interior"))).toBe(
      "/photos/suite-cliff-pool-interior.webp 1200w, /photos-hd/suite-cliff-pool-interior.webp 3840w",
    );
  });

  it("não oferece nada para uma foto sem versão HD", () => {
    expect(photoSrcSet(photoSrc("landing-hero"))).toBeUndefined();
  });

  it("não oferece nada para um endereço que não é de public/photos", () => {
    expect(photoSrcSet("/photos/thumbs/suite-cliff.webp")).toBeUndefined();
    expect(photoSrcSet("https://exemplo.com/suite-cliff.webp")).toBeUndefined();
  });
});
