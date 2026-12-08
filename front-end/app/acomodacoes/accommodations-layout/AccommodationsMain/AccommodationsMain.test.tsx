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

vi.mock("@/app/_shared/lib/api/hooks/useAccommodationTypes", () => ({
  useAccommodationTypes: () => ({ data: TYPES, error: false, loading: false, retry: () => {} }),
}));

/* A TV, trocada por teste. Na TV a página só deixa o pedido (TvRedirect). */
const screenMode = vi.hoisted(() => ({ tv: false }));
vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => screenMode.tv }));
vi.mock("../TvRedirect/TvRedirect", () => ({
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
  window.history.replaceState(null, "", "/acomodacoes");
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  screenMode.tv = false;
  push.mockClear();
});

describe("AccommodationsMain", () => {
  it("abre na suíte do hash", () => {
    window.history.replaceState(null, "", "/acomodacoes#villa-enseada");
    render(<AccommodationsMain />);

    expectFeatured("Villa Enseada");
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
});
