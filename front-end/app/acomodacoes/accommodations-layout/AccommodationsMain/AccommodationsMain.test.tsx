// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";

function type(code: string, name: string): AccommodationType {
  return {
    id: code,
    code,
    name,
    description: "",
    capacity: 2,
    nightlyRate: 1000,
    photoUrl: `/photos/${code}.webp`,
    amenities: [],
  };
}

const TYPES = [type("suite-falesia", "Suíte Falésia"), type("villa-enseada", "Villa Enseada")];

/* O SuiteText troca de página pela cortina (section-nav, que carrega o GSAP) e pelo router do Next: aqui nenhum dos dois importa. */
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/app/_shared/lib/section-nav", () => ({
  followWithCurtain: () => {},
  goToPage: () => false,
  pageReady: () => Promise.resolve(),
}));

/* O catálogo, trocado por teste: pronto (TYPES) por padrão. */
const catalog = vi.hoisted(() => ({
  data: null as AccommodationType[] | null,
  error: false,
  loading: false,
  retry: () => {},
}));
vi.mock("@/app/_shared/catalog/CatalogProvider/useCatalog", () => ({
  useCatalog: () => catalog,
}));

/* A TV, trocada por teste. Na TV a página só deixa o pedido (TvRedirect). */
const screenMode = vi.hoisted(() => ({ tv: false }));
vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => screenMode.tv }));
vi.mock("@/app/acomodacoes/accommodations-layout/TvRedirect/TvRedirect", () => ({
  default: ({ code }: { code: string | null }) => <div data-tv-redirect="" data-code={code ?? ""} />,
}));

import AccommodationsMain from "./AccommodationsMain";

/*
 * A suíte em destaque, pelo nome que o leitor de tela ouve: o h2 do
 * SuiteFeature é um VanishText (a frase escondida + as letras soltas), então
 * o textContent repetiria o nome.
 */
function expectFeatured(name: string) {
  expect(screen.getByRole("heading", { level: 2 }).isSameNode(screen.getByRole("heading", { level: 2, name }))).toBe(true);
}

beforeEach(() => {
  Object.assign(catalog, { data: TYPES, error: false, loading: false });
  window.history.replaceState(null, "", "/acomodacoes");
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  screenMode.tv = false;
  push.mockClear();
  delete document.documentElement.dataset.speed;
});

describe("AccommodationsMain", () => {
  it("abre na suíte do hash", () => {
    window.history.replaceState(null, "", "/acomodacoes#villa-enseada");
    render(<AccommodationsMain />);

    expectFeatured("Villa Enseada");
  });

  /*
   * Antes do catálogo, um esqueleto com as mesmas caixas (a foto, o texto e
   * o trilho) segura o lugar: a página não aparece de uma vez. O texto de
   * carregamento continua no status, para o leitor de tela.
   */
  it("enquanto o catálogo carrega, mostra o esqueleto e mantém o status", () => {
    Object.assign(catalog, { data: null, loading: true });
    const { container } = render(<AccommodationsMain />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("loading");
    expect(screen.getByRole("status").textContent).toBe("Carregando as acomodações…");
    expect(container.querySelector("[data-skeleton]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("com o catálogo pronto ou com erro, sem esqueleto", () => {
    render(<AccommodationsMain />);
    expect(document.querySelector("[data-skeleton]")).toBeNull();
    cleanup();

    Object.assign(catalog, { data: null, loading: false, error: true });
    render(<AccommodationsMain />);
    expect(document.querySelector("[data-skeleton]")).toBeNull();
    screen.getByRole("alert");
  });

  it("marca o catálogo pronto: é o sinal para a cortina de quem veio da página da suíte descer", () => {
    render(<AccommodationsMain />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("ready");
  });

  it("escolher no trilho escreve a suíte no hash", () => {
    render(<AccommodationsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Villa Enseada" }));

    expect(window.location.hash).toBe("#villa-enseada");
    expectFeatured("Villa Enseada");
  });

  it("acompanha o hash quando ele muda sem recarregar a página", () => {
    render(<AccommodationsMain />);
    expectFeatured("Suíte Falésia");

    act(() => {
      window.history.replaceState(null, "", "/acomodacoes#villa-enseada");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    expectFeatured("Villa Enseada");
  });

  it("na TV, a lista vira um pedido do Onde dormir", () => {
    screenMode.tv = true;
    render(<AccommodationsMain />);

    const redirect = document.querySelector<HTMLElement>("[data-tv-redirect]");
    expect(redirect?.dataset.code).toBe("");
    expect(screen.queryByRole("main")).toBeNull();
  });

  it("fora da TV, a lista não clica para a página da suíte pelo trilho", () => {
    render(<AccommodationsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Villa Enseada" }));

    expect(push).not.toHaveBeenCalled();
  });

  it("um clique logo depois do outro espera a troca acabar", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    render(<AccommodationsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Villa Enseada" }));
    fireEvent.click(screen.getByRole("button", { name: "Suíte Falésia" }));
    expectFeatured("Villa Enseada");
    expect(window.location.hash).toBe("#villa-enseada");

    vi.advanceTimersByTime(1200);
    fireEvent.click(screen.getByRole("button", { name: "Suíte Falésia" }));
    expectFeatured("Suíte Falésia");
  });

  it("com menos movimento a troca é instantânea, e o segundo clique vale na hora", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(prefers-reduced-motion: reduce)" }));
    render(<AccommodationsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Villa Enseada" }));
    fireEvent.click(screen.getByRole("button", { name: "Suíte Falésia" }));

    expectFeatured("Suíte Falésia");
    expect(window.location.hash).toBe("#suite-falesia");
  });

  it("na Velocidade lenta, a trava estica junto: aos 1200 ms ainda segura", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    document.documentElement.dataset.speed = "slow";
    render(<AccommodationsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Villa Enseada" }));
    vi.advanceTimersByTime(1200);
    fireEvent.click(screen.getByRole("button", { name: "Suíte Falésia" }));
    expectFeatured("Villa Enseada");

    // 1100 ms × 1,4 = 1540 ms.
    vi.advanceTimersByTime(400);
    fireEvent.click(screen.getByRole("button", { name: "Suíte Falésia" }));
    expectFeatured("Suíte Falésia");
  });
});
