// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PHOTO_LEVEL_ATTR, photoLevelScript } from "./photo-level-script";
import { photoSizes } from "./photo-quality";

const SIZES = "(min-width: 900px) 48vw, 92vw";
const SET = "/_next/image?url=%2Fphotos%2Fa.webp&w=640&q=75 640w, /_next/image?url=%2Fphotos%2Fa.webp&w=1080&q=75 1080w";
const SRC = "/_next/image?url=%2Fphotos%2Fa.webp&w=1080&q=75";

/* Roda o script como o navegador roda o do <head>. */
function runScript(): void {
  new Function(photoLevelScript)();
}

/* Uma foto como o servidor manda: lazy, marcada, com o sizes e a qualidade padrão. */
function photo(extra: Record<string, string> = {}): HTMLImageElement {
  const image = document.createElement("img");
  image.setAttribute(PHOTO_LEVEL_ATTR, "");
  image.setAttribute("loading", "lazy");
  image.setAttribute("sizes", SIZES);
  image.setAttribute("srcset", SET);
  image.setAttribute("src", SRC);
  for (const [name, value] of Object.entries(extra)) image.setAttribute(name, value);
  return image;
}

/* O observador entrega as fotos novas num microtask. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("photoLevelScript", () => {
  beforeEach(() => {
    Object.defineProperty(window, "devicePixelRatio", { value: 3, configurable: true });
  });

  afterEach(() => {
    document.documentElement.removeAttribute("data-photo-quality");
    document.body.innerHTML = "";
    document.dispatchEvent(new Event("DOMContentLoaded"));
  });

  it("no Leve, a foto que o HTML traz depois para em 1,5x e qualidade 50", async () => {
    document.documentElement.setAttribute("data-photo-quality", "light");
    runScript();
    const image = photo();
    document.body.append(image);
    await settle();

    expect(image.getAttribute("sizes")).toBe(photoSizes(SIZES, "light", 3));
    expect(image.getAttribute("srcset")).toBe(SET.replace(/q=75/g, "q=50"));
    expect(image.getAttribute("src")).toBe(SRC.replace("q=75", "q=50"));
  });

  it("acha a foto dentro de um bloco que chegou inteiro", async () => {
    document.documentElement.setAttribute("data-photo-quality", "light");
    runScript();
    const block = document.createElement("div");
    const image = photo();
    block.append(image);
    document.body.append(block);
    await settle();

    expect(image.getAttribute("srcset")).toContain("q=50");
  });

  it("encolhe o sizes uma vez só, mesmo quando o bloco e a foto chegam no mesmo lote", async () => {
    document.documentElement.setAttribute("data-photo-quality", "light");
    runScript();
    // O HTML chega aos pedaços: o bloco entra, a foto entra dentro dele, e o
    // observador entrega os dois registros juntos.
    const outer = document.createElement("section");
    const block = document.createElement("div");
    const image = photo();
    document.body.append(outer);
    outer.append(block);
    block.append(image);
    await settle();

    expect(image.getAttribute("sizes")).toBe(photoSizes(SIZES, "light", 3));
  });

  it("no Pesado, só a qualidade muda numa tela de 3x", async () => {
    document.documentElement.setAttribute("data-photo-quality", "heavy");
    runScript();
    const image = photo();
    document.body.append(image);
    await settle();

    expect(image.getAttribute("sizes")).toBe(SIZES);
    expect(image.getAttribute("srcset")).toBe(SET.replace(/q=75/g, "q=80"));
  });

  it("não mexe na foto sem a marca nem na que não é lazy (essa já foi pedida)", async () => {
    document.documentElement.setAttribute("data-photo-quality", "light");
    runScript();
    const plain = photo();
    plain.removeAttribute(PHOTO_LEVEL_ATTR);
    const eager = photo({ loading: "eager" });
    document.body.append(plain, eager);
    await settle();

    expect(plain.getAttribute("srcset")).toBe(SET);
    expect(eager.getAttribute("srcset")).toBe(SET);
  });

  it("sem nível no <html> (os Ajustes não rodaram), nada muda", async () => {
    runScript();
    const image = photo();
    document.body.append(image);
    await settle();

    expect(image.getAttribute("sizes")).toBe(SIZES);
    expect(image.getAttribute("srcset")).toBe(SET);
  });

  it("para de olhar quando o HTML termina de chegar", async () => {
    document.documentElement.setAttribute("data-photo-quality", "light");
    runScript();
    document.dispatchEvent(new Event("DOMContentLoaded"));
    const image = photo();
    document.body.append(image);
    await settle();

    expect(image.getAttribute("srcset")).toBe(SET);
  });
});
