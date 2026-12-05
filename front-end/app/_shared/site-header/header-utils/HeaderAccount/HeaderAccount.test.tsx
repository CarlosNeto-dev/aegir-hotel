// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { path } = vi.hoisted(() => ({ path: { current: "/" } }));

vi.mock("next/navigation", () => ({
  usePathname: () => path.current,
}));

vi.mock("../../../auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ guest: null, status: "ready" }),
}));

vi.mock("../../../panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ layer: null, toggle: vi.fn() }),
}));

import HeaderAccount from "./HeaderAccount";

afterEach(cleanup);

describe("HeaderAccount", () => {
  it.each([
    ["/", true],
    ["/minhas-reservas", true],
    ["/pagamentos", true],
    ["/acomodacoes", false],
    ["/redefinir-senha", false],
  ])("em %s o círculo da conta aparece: %s", (pathname, shown) => {
    path.current = pathname;
    render(<HeaderAccount />);

    expect(screen.queryByRole("button", { name: "Entrar na sua conta" }) !== null).toBe(shown);
  });
});
