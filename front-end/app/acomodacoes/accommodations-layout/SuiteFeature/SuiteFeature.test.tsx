// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { shardFor } from "@/app/_shared/catalog/catalog-shards";
import { shardPath } from "@/app/_shared/lib/data/places";
import { withDetails } from "@/app/_shared/lib/data/suite-details";

/* O SuiteText troca de página pela cortina (section-nav, que carrega o GSAP) e pelo router do Next: aqui nenhum dos dois importa. */
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/app/_shared/lib/section-nav", () => ({ followWithCurtain: () => {} }));

import SuiteFeature from "./SuiteFeature";

function type(code: string, name: string): AccommodationType {
  return {
    id: code,
    code,
    name,
    description: `Descrição de ${name}.`,
    capacity: 2,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: [],
  };
}

const SUITES = [
  type("suite-falesia", "Suíte Falésia"),
  type("villa-enseada", "Villa Enseada"),
  type("casa-farol", "Casa Farol"),
].map(withDetails);

afterEach(cleanup);

/*
 * O jsdom não tem AnimationEvent, e sem ele o React escuta o nome antigo
 * (webkitAnimationEnd). O molde entra antes do React carregar.
 */
vi.hoisted(() => {
  if ("AnimationEvent" in window) return;
  class AnimationEventShim extends Event {
    animationName: string;
    constructor(type: string, init: EventInit & { animationName?: string } = {}) {
      super(type, init);
      this.animationName = init.animationName ?? "";
    }
  }
  Object.assign(window, { AnimationEvent: AnimationEventShim });
});

function animationEnd(target: Element, animationName: string) {
  fireEvent(target, new AnimationEvent("animationend", { bubbles: true, animationName }));
}

/* As camadas da foto grande (a foto é o primeiro filho da seção). */
function layers(container: HTMLElement) {
  return Array.from(container.querySelector("section > div:first-child")?.children ?? []) as HTMLElement[];
}

/* Os blocos de texto da pilha, um por suíte (a pilha é o último filho da seção). */
function blocks(container: HTMLElement) {
  return Array.from(container.querySelector("section > div:last-child")?.children ?? []) as HTMLElement[];
}

describe("SuiteFeature", () => {
  it("a foto de cima diz o que mostra (a legenda), como na página da suíte", () => {
    const { container } = render(<SuiteFeature suites={SUITES} active={1} />);
    const image = layers(container).at(-1)?.querySelector("img");

    expect(SUITES[1].photos[0].caption).not.toBe("");
    expect(image?.getAttribute("alt")).toBe(SUITES[1].photos[0].caption);
  });

  it("só o texto ativo existe para o leitor de tela e para o foco", () => {
    const { container } = render(<SuiteFeature suites={SUITES} active={1} />);

    const all = blocks(container);
    expect(all).toHaveLength(3);
    all.forEach((block, index) => {
      if (index === 1) {
        expect(block.hasAttribute("data-on")).toBe(true);
        expect(block.getAttribute("aria-hidden")).toBeNull();
        expect(block.hasAttribute("inert")).toBe(false);
      } else {
        expect(block.hasAttribute("data-on")).toBe(false);
        expect(block.getAttribute("aria-hidden")).toBe("true");
        expect(block.hasAttribute("inert")).toBe(true);
      }
    });
    expect(screen.getAllByRole("link", { name: "Ver a suíte" })).toHaveLength(1);
  });

  it("a seção se chama pela suíte ativa, mesmo com trocas seguidas", () => {
    const { container, rerender } = render(<SuiteFeature suites={SUITES} active={0} />);

    for (const [active, name] of [[1, "Villa Enseada"], [2, "Casa Farol"], [0, "Suíte Falésia"]] as const) {
      rerender(<SuiteFeature suites={SUITES} active={active} />);
      const named = container.querySelectorAll("#suite-feature-name");
      expect(named).toHaveLength(1);
      expect(screen.getByRole("region", { name })).toBeTruthy();
    }
  });

  it("o nome vem letra por letra, mas o leitor de tela ouve a frase inteira", () => {
    render(<SuiteFeature suites={SUITES} active={1} />);

    const heading = screen.getByRole("heading", { level: 2, name: "Villa Enseada" });
    const letters = heading.querySelectorAll("[aria-hidden='true'] [style*='--i']");
    expect(letters).toHaveLength("VillaEnseada".length);
  });

  it("cada camada da foto leva o recorte da sua suíte, para o formato Fragmentos dos Ajustes", async () => {
    const { container, rerender } = render(<SuiteFeature suites={SUITES} active={0} />);
    const shard = (index: number) => shardPath(SUITES[index].details?.shard ?? shardFor(index));

    expect(layers(container)[0].style.getPropertyValue("--shard")).toBe(shard(0));

    rerender(<SuiteFeature suites={SUITES} active={2} />);
    await waitFor(() => expect(layers(container)).toHaveLength(2));
    expect(layers(container)[0].style.getPropertyValue("--shard")).toBe(shard(0));
    expect(layers(container)[1].style.getPropertyValue("--shard")).toBe(shard(2));
  });

  it("a foto nova só tira as de baixo quando termina de assentar", async () => {
    const { container, rerender } = render(<SuiteFeature suites={SUITES} active={0} />);
    rerender(<SuiteFeature suites={SUITES} active={1} />);

    // Sem decode() no jsdom, a foto nova entra logo depois, por cima da antiga.
    await waitFor(() => expect(layers(container)).toHaveLength(2));

    const fresh = layers(container)[1];
    animationEnd(fresh.querySelector("img")!, "nudge");
    expect(layers(container)).toHaveLength(2);

    animationEnd(fresh.querySelector("img")!, "photo-settle");
    expect(layers(container)).toHaveLength(1);
    expect(layers(container)[0].hasAttribute("data-fresh")).toBe(false);
  });

  it("trocas quase instantâneas: uma troca de foto por vez, e ela vai direto para a última suíte", async () => {
    const { container, rerender } = render(<SuiteFeature suites={SUITES} active={0} />);
    rerender(<SuiteFeature suites={SUITES} active={1} />);
    await waitFor(() => expect(layers(container)).toHaveLength(2));

    // Duas trocas no meio da primeira: a do meio (0) nunca entra, só a última (2) espera.
    rerender(<SuiteFeature suites={SUITES} active={0} />);
    rerender(<SuiteFeature suites={SUITES} active={2} />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(layers(container)).toHaveLength(2);

    animationEnd(layers(container)[1].querySelector("img")!, "photo-settle");
    await waitFor(() => expect(layers(container)).toHaveLength(2));
    expect(layers(container)[1].querySelector("img")?.getAttribute("src")).toContain("casa-farol");
    expect(layers(container)[1].hasAttribute("data-fresh")).toBe(true);
  });});
