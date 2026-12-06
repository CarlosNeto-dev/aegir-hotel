import { describe, expect, it } from "vitest";
import { photoSrc, photoSrcSet } from "./photo-paths";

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
