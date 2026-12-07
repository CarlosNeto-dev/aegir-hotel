// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toggle } = vi.hoisted(() => ({ toggle: vi.fn() }));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ layer: null, toggle }),
}));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ guest: null, status: "ready" }),
}));
vi.mock("../../landing-layout/CatalogProvider/CatalogProvider", () => ({
  useCatalog: () => ({ data: null, error: null, loading: true, retry: () => {} }),
}));
// O arco e as páginas das seções usam GSAP; aqui só importa a barra de cima.
vi.mock("../TvArc/TvArc", () => ({ default: () => <div data-arc="" /> }));
vi.mock("../TvSection/TvSection", () => ({ default: () => <div data-section="" data-tv-scroll="" /> }));
vi.mock("../TvIsland/TvIsland", () => ({ default: () => <div data-island="" /> }));

import { HINT_IDLE_MS } from "@/app/_shared/lib/device/useIdleHint";
import TvLanding from "./TvLanding";

/* A cápsula Tema/Ajustes mora fora do TvLanding, como na página. */
function renderWithCapsule() {
  const capsule = document.createElement("div");
  capsule.setAttribute("data-settings-capsule", "");
  capsule.innerHTML = `<button type="button">Tema</button><button type="button">Ajustes</button>`;
  document.body.append(capsule);
  return render(<TvLanding />);
}

beforeEach(() => {
  toggle.mockReset();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

describe("TvLanding", () => {
  it("no início, mostra Reservar (para as acomodações) e a conta", () => {
    renderWithCapsule();

    expect(screen.getByRole("link", { name: "Reservar" }).getAttribute("href")).toBe("/acomodacoes");
    expect(screen.getByRole("button", { name: "Entrar na sua conta" })).toBeTruthy();
  });

  it("▲ sobe para Reservar, e ▶ anda por Reservar, conta, Tema e Ajustes", () => {
    renderWithCapsule();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(document.activeElement?.textContent).toBe("Reservar");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Entrar na sua conta");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.textContent).toBe("Tema");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.textContent).toBe("Ajustes");
  });

  it("numa seção com texto que não cabe, ▼ e ▲ rolam o texto, e o ▲ no topo volta para o arco", () => {
    renderWithCapsule();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "Enter" });

    const page = document.querySelector<HTMLElement>("[data-tv-scroll]");
    expect(page).not.toBeNull();
    Object.defineProperty(page, "scrollHeight", { value: 1000 });
    Object.defineProperty(page, "clientHeight", { value: 400 });

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(page?.scrollTop).toBe(280);

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(page?.scrollTop).toBe(0);
    expect(document.querySelector("[data-section]")).not.toBeNull();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(document.querySelector("[data-section]")).toBeNull();
  });

  it("▼ desce de novo para o arco", () => {
    renderWithCapsule();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "ArrowDown" });

    expect(document.activeElement).toBe(document.body);
  });

  it("a dica das teclas some na primeira tecla e volta depois de um tempo parado", () => {
    vi.useFakeTimers();
    renderWithCapsule();
    const hint = () => document.querySelector("p[aria-hidden='true']");

    expect(hint()?.hasAttribute("data-hidden")).toBe(false);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(hint()?.hasAttribute("data-hidden")).toBe(true);

    act(() => vi.advanceTimersByTime(HINT_IDLE_MS));
    expect(hint()?.hasAttribute("data-hidden")).toBe(false);
    vi.useRealTimers();
  });
});
