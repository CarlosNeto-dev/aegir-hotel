// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, type Settings } from "../settings-utils/settings-options";
import { usePhotoLevel, usePhotoQuality } from "./usePhotoLevel";

type Fake = { settings: Settings; ready: boolean } | null;
let fake: Fake = null;

vi.mock("../SettingsProvider/SettingsProvider", () => ({
  useOptionalSettings: () => fake,
}));

function withLevel(photoQuality: Settings["photoQuality"], ready = true): Fake {
  return { settings: { ...DEFAULT_SETTINGS, photoQuality }, ready };
}

afterEach(() => {
  fake = null;
});

describe("usePhotoQuality", () => {
  it("é o Médio até os Ajustes salvos chegarem, e o salvo depois", () => {
    fake = withLevel("light", false);
    const { result, rerender } = renderHook(() => usePhotoQuality());
    expect(result.current).toBe("medium");

    fake = withLevel("light");
    rerender();
    expect(result.current).toBe("light");
  });
});

describe("usePhotoLevel", () => {
  it("fora do SettingsProvider, a foto fica como o Next a daria", () => {
    const { result } = renderHook(() => usePhotoLevel("92vw"));

    expect(result.current).toEqual({ sizes: "92vw", quality: 75 });
  });

  it("antes de os Ajustes salvos chegarem, o mesmo HTML do servidor", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    fake = withLevel("light", false);

    const { result } = renderHook(() => usePhotoLevel("92vw"));

    expect(result.current).toEqual({ sizes: "92vw", quality: 75 });
  });

  it("no Leve, para em 1,5x e mais comprimida", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    fake = withLevel("light");

    const { result } = renderHook(() => usePhotoLevel("92vw"));

    expect(result.current).toEqual({ sizes: "calc(92vw * 0.5)", quality: 50 });
  });

  it("no Pesado, a densidade da tela e a qualidade máxima", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    fake = withLevel("heavy");

    const { result } = renderHook(() => usePhotoLevel("92vw"));

    expect(result.current).toEqual({ sizes: "92vw", quality: 80 });
  });

  it("uma foto que já estava baixando não é pedida de novo; uma troca de nível vale", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const image = { current: photo("92vw", "/_next/image?url=a&w=1080&q=75") };
    fake = withLevel("light");

    const { result, rerender } = renderHook(() => usePhotoLevel("92vw", image));
    expect(result.current).toEqual({ sizes: "92vw", quality: 75 });

    fake = withLevel("heavy");
    rerender();
    expect(result.current).toEqual({ sizes: "92vw", quality: 80 });

    fake = withLevel("light");
    rerender();
    expect(result.current).toEqual({ sizes: "calc(92vw * 0.5)", quality: 50 });
  });

  it("uma foto que o script do <head> já pôs no nível fica nele (o mesmo arquivo, nada de novo)", () => {
    vi.stubGlobal("devicePixelRatio", 3);
    const image = { current: photo("calc(92vw * 0.5)", "/_next/image?url=a&w=640&q=50") };
    fake = withLevel("light");

    const { result } = renderHook(() => usePhotoLevel("92vw", image));

    expect(result.current).toEqual({ sizes: "calc(92vw * 0.5)", quality: 50 });
  });
});

/* Uma <img> que já escolheu um arquivo, com o sizes que está no HTML. */
function photo(sizes: string, currentSrc: string): HTMLImageElement {
  const image = document.createElement("img");
  image.setAttribute("sizes", sizes);
  Object.defineProperty(image, "currentSrc", { value: currentSrc });
  return image;
}
