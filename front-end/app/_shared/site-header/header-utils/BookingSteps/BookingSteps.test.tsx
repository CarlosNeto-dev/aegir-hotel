// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { path, catalog, router, follow } = vi.hoisted(() => ({
  path: { current: "/acomodacoes" },
  router: { push: () => {} },
  follow: { calls: [] as unknown[][] },
  catalog: {
    data: null as { code: string; name: string }[] | null,
    error: false,
    loading: false,
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => path.current,
  useRouter: () => router,
}));

vi.mock("@/app/_shared/lib/section-nav", () => ({
  followWithCurtain: (...args: unknown[]) => follow.calls.push(args),
}));

vi.mock("@/app/_shared/lib/api/hooks/useAccommodationTypes", () => ({
  useAccommodationTypes: () => ({ ...catalog, retry: () => {} }),
}));

import BookingSteps from "./BookingSteps";

const LOADED = [
  { code: "suite-falesia", name: "Suíte Falésia" },
  { code: "villa-enseada", name: "Villa Enseada" },
];

beforeEach(() => {
  path.current = "/acomodacoes";
  catalog.data = LOADED;
  catalog.error = false;
  catalog.loading = false;
  follow.calls = [];
  /* O jsdom não tem ResizeObserver; a pílula só precisa que ele exista. */
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("BookingSteps", () => {
  it("na lista, Acomodações é a página atual e a suíte ainda não é link", () => {
    render(<BookingSteps />);

    expect(screen.getByRole("link", { name: "Acomodações" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByText("Sua suíte")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Sua suíte" })).toBeNull();
  });

  it("na página da suíte, mostra o nome dela e volta à lista naquela suíte", () => {
    path.current = "/acomodacoes/villa-enseada";
    render(<BookingSteps />);

    expect(screen.getByText("Villa Enseada").getAttribute("aria-current")).toBe("page");
    const back = screen.getByRole("link", { name: "Acomodações" });
    expect(back.getAttribute("href")).toBe("/acomodacoes#villa-enseada");
    expect(back.getAttribute("aria-current")).toBeNull();
  });

  it("na página da suíte, o link das acomodações leva o chevron de voltar (o do celular)", () => {
    path.current = "/acomodacoes/villa-enseada";
    render(<BookingSteps />);
    const back = screen.getByRole("link", { name: "Acomodações" });

    expect(back.querySelector("[data-back]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("na lista, o link das acomodações não tem o chevron", () => {
    render(<BookingSteps />);

    expect(screen.getByRole("link", { name: "Acomodações" }).querySelector("[data-back]")).toBeNull();
  });

  it("com um código que não existe, não mostra o nome de outra suíte", () => {
    path.current = "/acomodacoes/nao-existe";
    render(<BookingSteps />);

    expect(screen.getByText("Sua suíte")).toBeTruthy();
    expect(screen.queryByText("Suíte Falésia")).toBeNull();
  });

  it.each([
    ["carregando", { data: null, error: false, loading: true }],
    ["com erro", { data: null, error: true, loading: false }],
  ])("com o catálogo %s, a etapa da suíte diz Sua suíte", (_label, state) => {
    path.current = "/acomodacoes/villa-enseada";
    Object.assign(catalog, state);
    render(<BookingSteps />);

    expect(screen.getByText("Sua suíte")).toBeTruthy();
  });

  it("a etapa da suíte tem a largura do nome em px: a pílula cresce e encolhe com transição, sem tranco", () => {
    /* O jsdom não mede texto: cada letra vale 10px. */
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return (this.textContent ?? "").length * 10;
    });
    const step = () => screen.getByText(/Sua suíte|Villa Enseada|Suíte Falésia/).closest("li");

    const { rerender } = render(<BookingSteps />);
    expect(step()?.style.width).toBe(`${"Sua suíte".length * 10}px`);

    path.current = "/acomodacoes/villa-enseada";
    rerender(<BookingSteps />);
    expect(step()?.style.width).toBe(`${"Villa Enseada".length * 10}px`);

    path.current = "/acomodacoes/suite-falesia";
    rerender(<BookingSteps />);
    expect(step()?.style.width).toBe(`${"Suíte Falésia".length * 10}px`);
    vi.restoreAllMocks();
  });

  it("quando o texto muda de tamanho sem mudar de nome (a fonte chegou, o tamanho do texto nos Ajustes), a etapa acompanha", () => {
    let letter = 10;
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return (this.textContent ?? "").length * letter;
    });
    const observers: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          observers.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    path.current = "/acomodacoes/villa-enseada";
    render(<BookingSteps />);
    const step = screen.getByText("Villa Enseada").closest("li");
    expect(step?.style.width).toBe(`${"Villa Enseada".length * 10}px`);

    letter = 11;
    act(() => observers.forEach((notify) => notify()));

    expect(step?.style.width).toBe(`${"Villa Enseada".length * 11}px`);
    vi.restoreAllMocks();
  });

  it("da página da suíte, voltar para Acomodações passa pela cortina", () => {
    path.current = "/acomodacoes/villa-enseada";
    render(<BookingSteps />);

    fireEvent.click(screen.getByRole("link", { name: "Acomodações" }));

    expect(follow.calls).toHaveLength(1);
    const [, href, label, push] = follow.calls[0];
    expect([href, label, push]).toEqual(["/acomodacoes#villa-enseada", "Acomodações", router.push]);
  });

  it("na lista, Acomodações é a própria página: o clique não chama a cortina", () => {
    render(<BookingSteps />);

    fireEvent.click(screen.getByRole("link", { name: "Acomodações" }));

    expect(follow.calls).toHaveLength(0);
  });
});