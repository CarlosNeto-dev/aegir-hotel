// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));

const { panels, open, close } = vi.hoisted(() => ({
  panels: { layer: null as string | null },
  open: vi.fn(),
  close: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/minhas-reservas",
}));

vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({
  usePanels: () => ({ layer: panels.layer, open, close }),
}));

/* A marca rola até a seção com o GSAP, que pede o matchMedia já na importação; aqui ela não é o assunto. */
vi.mock("@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand", () => ({ default: () => null }));

import SiteHeaderMobileAccount from "./SiteHeaderMobileAccount";

beforeEach(() => {
  panels.layer = null;
  open.mockReset();
  close.mockReset();
  /* O jsdom não tem matchMedia; o menu só precisa que ele exista. */
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("SiteHeaderMobileAccount", () => {
  it("fechado, o botão Menu abre o menu", () => {
    render(<SiteHeaderMobileAccount />);
    const button = screen.getByRole("button", { name: "Menu" });

    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(open).toHaveBeenCalledWith("menu");
  });

  it("o menu aberto mostra as páginas da conta, os dados e o Reservar", () => {
    panels.layer = "menu";
    render(<SiteHeaderMobileAccount />);

    expect(screen.getByRole("button", { name: "Fechar" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("link", { name: "Minhas reservas" }).getAttribute("aria-current")).toBe("page");
    expect(screen.queryByRole("link", { name: "Pagamentos" })).toBeNull();
    expect(screen.getByRole("link", { name: "Dados da conta" }).getAttribute("href")).toBe("/dados-da-conta");
    expect(screen.getByRole("link", { name: "Reservar" }).getAttribute("href")).toBe("/acomodacoes");
  });

  it("Dados da conta é a página dela: fecha o menu e não abre o painel", () => {
    panels.layer = "menu";
    render(<SiteHeaderMobileAccount />);

    expect(screen.queryByRole("button", { name: "Dados da conta" })).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Dados da conta" }));
    expect(close).toHaveBeenCalled();
    expect(open).not.toHaveBeenCalledWith("account");
  });

  it("clicar numa página fecha o menu", () => {
    panels.layer = "menu";
    render(<SiteHeaderMobileAccount />);

    fireEvent.click(screen.getByRole("link", { name: "Minhas reservas" }));
    expect(close).toHaveBeenCalled();
  });

  it("Esc fecha o menu", () => {
    panels.layer = "menu";
    render(<SiteHeaderMobileAccount />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(close).toHaveBeenCalled();
  });

  it("com o menu aberto, o foco vai para a primeira página", () => {
    panels.layer = "menu";
    render(<SiteHeaderMobileAccount />);

    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Minhas reservas" }));
  });
});
