// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { path, panels, toggle } = vi.hoisted(() => ({
  path: { current: "/minhas-reservas" },
  panels: { layer: null as string | null },
  toggle: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => path.current,
}));

vi.mock("../../../panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ layer: panels.layer, toggle }),
}));

import AccountTabs from "./AccountTabs";

beforeEach(() => {
  path.current = "/minhas-reservas";
  panels.layer = null;
  toggle.mockReset();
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

describe("AccountTabs", () => {
  it("marca a aba da página atual", () => {
    render(<AccountTabs />);

    expect(screen.getByRole("link", { name: "Minhas reservas" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Pagamentos" }).getAttribute("aria-current")).toBeNull();
  });

  it("num subcaminho, a aba da página-mãe continua marcada", () => {
    path.current = "/pagamentos/recibo";
    render(<AccountTabs />);

    expect(screen.getByRole("link", { name: "Pagamentos" }).getAttribute("aria-current")).toBe("page");
  });

  it("as abas levam às páginas da conta", () => {
    render(<AccountTabs />);

    expect(screen.getByRole("link", { name: "Minhas reservas" }).getAttribute("href")).toBe("/minhas-reservas");
    expect(screen.getByRole("link", { name: "Pagamentos" }).getAttribute("href")).toBe("/pagamentos");
  });

  it("Dados da conta é um botão que abre o painel da conta", () => {
    render(<AccountTabs />);
    const button = screen.getByRole("button", { name: "Dados da conta" });

    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    expect(button.getAttribute("aria-controls")).toBe("painel-conta");
    expect(button.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(button);
    expect(toggle).toHaveBeenCalledWith("account");
  });

  it("com o painel da conta aberto, o botão diz que está expandido", () => {
    panels.layer = "account";
    render(<AccountTabs />);

    expect(screen.getByRole("button", { name: "Dados da conta" }).getAttribute("aria-expanded")).toBe("true");
  });
});
