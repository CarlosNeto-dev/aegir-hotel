// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { push, goToLanding } = vi.hoisted(() => ({
  push: vi.fn(),
  goToLanding: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/app/_shared/lib/section-nav", () => ({ goToLanding, followWithCurtain: vi.fn() }));

import BookingsEmpty from "./BookingsEmpty";

beforeEach(() => {
  push.mockReset();
  goToLanding.mockReset();
});

afterEach(cleanup);

describe("BookingsEmpty", () => {
  it("convida a reservar, com os dois caminhos", () => {
    render(<BookingsEmpty />);

    expect(screen.getByText("Você ainda não tem reservas.")).toBeTruthy();
    expect(
      screen.getByText(
        "Quando reservar, cada estadia aparece aqui com as datas, a acomodação e o status.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver acomodações" }).getAttribute("href")).toBe(
      "/acomodacoes",
    );
    expect(screen.getByRole("link", { name: "Conhecer o hotel" }).getAttribute("href")).toBe("/");
  });

  it("o postal é só enfeite: o leitor de tela não o lê", () => {
    const { container } = render(<BookingsEmpty />);
    const postcard = container.querySelector('[aria-hidden="true"]');

    expect(postcard?.textContent).toContain("Milos");
    expect(postcard?.textContent).toContain("Sua primeira estadia ainda está por escrever.");
    expect(postcard?.querySelector("img")?.getAttribute("alt")).toBe("");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("o postal vazio não tem carimbo: só o selo em branco", () => {
    const { container } = render(<BookingsEmpty />);
    const postcard = container.querySelector('[aria-hidden="true"]');

    expect(postcard?.textContent).toContain("SELO");
    expect(postcard?.textContent).not.toMatch(/\d{2}\/\d{2}/);
  });

  it("Conhecer o hotel vai para a landing atrás da cortina, sem esperar com a tela parada", () => {
    goToLanding.mockReturnValue(true);
    render(<BookingsEmpty />);

    const link = screen.getByRole("link", { name: "Conhecer o hotel" });
    const allowed = fireEvent.click(link);

    expect(goToLanding).toHaveBeenCalledWith("O hotel", push);
    expect(allowed).toBe(false);
  });

  it("sem cortina (movimento reduzido), o link segue como um link comum", () => {
    goToLanding.mockReturnValue(false);
    render(<BookingsEmpty />);

    const allowed = fireEvent.click(screen.getByRole("link", { name: "Conhecer o hotel" }));

    expect(goToLanding).toHaveBeenCalled();
    expect(allowed).toBe(true);
  });

  it("Ctrl+clique abre em outra aba, sem cortina", () => {
    render(<BookingsEmpty />);

    fireEvent.click(screen.getByRole("link", { name: "Conhecer o hotel" }), { ctrlKey: true });

    expect(goToLanding).not.toHaveBeenCalled();
  });
});
