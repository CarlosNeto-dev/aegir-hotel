// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const catalog = vi.hoisted(() => ({ data: null as object[] | null, error: false, loading: true, retry: () => {} }));

vi.mock("@/app/_shared/lib/api/hooks/useAccommodationTypes", () => ({
  useAccommodationTypes: () => catalog,
}));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({ useAuth: () => ({ guest: null, status: "ready" }) }));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({ usePanels: () => ({ openAccountView: () => {} }) }));

/* A TV, trocada por teste. Na TV a página só deixa o pedido (TvRedirect). */
const screenMode = vi.hoisted(() => ({ tv: false }));
vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => screenMode.tv }));
vi.mock("@/app/acomodacoes/accommodations-layout/TvRedirect/TvRedirect", () => ({
  default: ({ code }: { code: string | null }) => <div data-tv-redirect="" data-code={code ?? ""} />,
}));

import BookingMain from "./BookingMain";

/* jsdom não tem matchMedia, e um módulo da página o lê ao ser importado: o falso entra antes do import e de novo a cada teste. */
const fakeMatchMedia = vi.hoisted(() => {
  const fake = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  globalThis.matchMedia = fake as unknown as typeof matchMedia;
  return fake;
});

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(() => {
  cleanup();
  screenMode.tv = false;
  catalog.error = false;
});

describe("BookingMain", () => {
  it("na TV, a página da suíte vira um pedido de reserva", () => {
    screenMode.tv = true;
    Object.assign(catalog, { data: [], loading: false });
    render(<BookingMain initialCode="villa-enseada" />);

    expect(document.querySelector<HTMLElement>("[data-tv-redirect]")?.dataset.code).toBe("villa-enseada");
    expect(screen.queryByRole("main")).toBeNull();
  });

  it("enquanto o catálogo carrega, a página ainda não está pronta para a cortina descer", () => {
    Object.assign(catalog, { data: null, loading: true });
    render(<BookingMain initialCode="villa-enseada" />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("loading");
  });

  /*
   * Antes do catálogo, um esqueleto do palco ocupa o lugar (a página não
   * aparece de uma vez), e o texto continua no status para o leitor de tela.
   */
  it("enquanto carrega, mostra o esqueleto do palco e mantém o status", () => {
    Object.assign(catalog, { data: null, loading: true });
    const { container } = render(<BookingMain initialCode="villa-enseada" />);

    expect(screen.getByRole("status").textContent).toBe("Carregando as suítes…");
    const skeleton = container.querySelector<HTMLElement>("[data-skeleton]");
    expect(skeleton?.getAttribute("aria-hidden")).toBe("true");
  });

  /*
   * O header e a cápsula dos Ajustes leem data-booking-mobile. Se a marca só
   * chega com o catálogo, o header troca de forma na frente da pessoa.
   */
  it("no celular, a marca data-booking-mobile já vem com o esqueleto", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      ...fakeMatchMedia(),
      matches: query === "(max-width: 879px)",
    }));
    Object.assign(catalog, { data: null, loading: true });
    const { container } = render(<BookingMain initialCode="villa-enseada" />);

    expect(container.querySelector("[data-skeleton][data-booking-mobile]")).toBeTruthy();
  });

  it("no computador, o esqueleto vem sem a marca do celular", () => {
    Object.assign(catalog, { data: null, loading: true });
    const { container } = render(<BookingMain initialCode="villa-enseada" />);

    expect(container.querySelector("[data-skeleton]")).toBeTruthy();
    expect(container.querySelector("[data-booking-mobile]")).toBeNull();
  });

  it("com erro, sem esqueleto: só a mensagem e o tentar de novo", () => {
    Object.assign(catalog, { data: null, loading: false, error: true });
    const { container } = render(<BookingMain initialCode="villa-enseada" />);

    expect(container.querySelector("[data-skeleton]")).toBeNull();
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("quando o catálogo chega (mesmo vazio ou com erro), marca pronto", () => {
    Object.assign(catalog, { data: [], loading: false });
    render(<BookingMain initialCode="villa-enseada" />);

    expect(screen.getByRole("main").getAttribute("data-catalog")).toBe("ready");
  });
});

describe("o palco da suíte", () => {
  const cliff = {
    id: "1",
    code: "suite-falesia",
    name: "Suíte Falésia",
    description: "",
    capacity: 2,
    nightlyRate: 8700,
    photoUrl: "/photos/suite-cliff.webp",
    amenities: [],
  };

  it("uma tela só: um h1, as setas das fotos e as três gavetas, sem o contador antigo", () => {
    Object.assign(catalog, { data: [cliff], loading: false });
    const { container } = render(<BookingMain initialCode="suite-falesia" />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Próxima foto" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /A suíte/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /O que a suíte tem/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Percurso e regras/ })).toBeTruthy();
    expect(container.textContent).not.toMatch(/01 \/ 0/);
  });
});
