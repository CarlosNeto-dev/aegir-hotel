// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { path, auth } = vi.hoisted(() => ({
  path: { current: "/" },
  auth: { guest: null as { name: string; email: string } | null, status: "ready" },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => path.current,
}));

vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => auth,
}));

/* O círculo é decorativo (aria-hidden): aqui só importa o nome do botão. */
vi.mock("@/app/_shared/auth/GuestAvatar/GuestAvatar", () => ({ default: () => null }));

vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({
  usePanels: () => ({ layer: null, toggle: vi.fn() }),
}));

import HeaderAccount from "./HeaderAccount";

afterEach(() => {
  cleanup();
  auth.guest = null;
  path.current = "/";
});

describe("HeaderAccount", () => {
  it.each([
    ["/", true],
    ["/minhas-reservas", true],
    ["/pix", false],
    ["/acomodacoes", true],
    ["/redefinir-senha", false],
  ])("em %s o círculo da conta aparece: %s", (pathname, shown) => {
    path.current = pathname;
    render(<HeaderAccount />);

    expect(screen.queryByRole("button", { name: "Entrar na sua conta" }) !== null).toBe(shown);
  });

  it("depois do login, o nome do botão começa pelo que se lê nele (Olá, primeiro nome)", () => {
    auth.guest = { name: "Ana Souza", email: "ana@exemplo.com" };
    render(<HeaderAccount />);

    const button = screen.getByRole("button");
    expect(button.textContent).toContain("Olá, Ana");
    expect(button.getAttribute("aria-label")).toBe("Olá, Ana. Sua conta, Ana Souza");
  });
});
