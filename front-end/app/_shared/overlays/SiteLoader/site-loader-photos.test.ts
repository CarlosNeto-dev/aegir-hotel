// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOADER_PHOTO_ATTR, loaderPhotosScript } from "./site-loader-photos";

/* Uma foto da tela de carregamento como o servidor manda: só o endereço do arquivo, sem src. */
function photo(): HTMLImageElement {
  const image = document.createElement("img");
  image.setAttribute(LOADER_PHOTO_ATTR, "/photos/lobby.webp");
  document.body.append(image);
  return image;
}

function run(level: string | null, dpr: number): HTMLImageElement {
  if (level) document.documentElement.setAttribute("data-photo-quality", level);
  vi.stubGlobal("devicePixelRatio", dpr);
  const image = photo();
  new Function(loaderPhotosScript)();
  return image;
}

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-photo-quality");
});

describe("loaderPhotosScript", () => {
  it("no Leve, para em 1,5x, mais comprimida, a partir de 256 px", () => {
    const image = run("light", 3);

    expect(image.sizes).toBe("calc(100vw * 0.5)");
    expect(image.srcset).toContain("/_next/image?url=%2Fphotos%2Flobby.webp&w=256&q=50 256w");
    expect(image.srcset).toContain("&w=3840&q=50 3840w");
  });

  it("no Médio, para em 2x com a qualidade padrão", () => {
    const image = run("medium", 3);

    expect(image.sizes).toBe("calc(100vw * 0.6667)");
    expect(image.srcset).toContain("&w=1080&q=75 1080w");
  });

  it("no Pesado, a densidade da tela e a qualidade máxima", () => {
    const image = run("heavy", 3);

    expect(image.sizes).toBe("100vw");
    expect(image.srcset).toContain("&w=1920&q=80 1920w");
  });

  it("sem a marca no <html> (script dos Ajustes falhou), o Médio", () => {
    const image = run(null, 1);

    expect(image.sizes).toBe("100vw");
    expect(image.srcset).toContain("&q=75 ");
  });

  it("dá um src de reserva para o navegador sem srcset", () => {
    const image = run("medium", 1);

    expect(image.getAttribute("src")).toBe("/_next/image?url=%2Fphotos%2Flobby.webp&w=1080&q=75");
  });
});
