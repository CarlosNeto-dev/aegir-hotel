// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { path } = vi.hoisted(() => ({
  path: { current: "/minhas-reservas" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => path.current,
}));

import AccountTabs from "./AccountTabs";

beforeEach(() => {
  path.current = "/minhas-reservas";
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
    expect(screen.getByRole("link", { name: "Dados da conta" }).getAttribute("aria-current")).toBeNull();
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
    expect(screen.getByRole("link", { name: "Dados da conta" }).getAttribute("href")).toBe("/dados-da-conta");
  });

  it("Dados da conta é um link para a página dela, não um botão do painel", () => {
    render(<AccountTabs />);

    expect(screen.queryByRole("button", { name: "Dados da conta" })).toBeNull();
  });

  it("na página Dados da conta, a aba dela fica ativa", () => {
    path.current = "/dados-da-conta";
    render(<AccountTabs />);

    expect(screen.getByRole("link", { name: "Dados da conta" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Minhas reservas" }).getAttribute("aria-current")).toBeNull();
  });
});
