// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/*
 * Só os pedidos à API são falsos. O login fica espiado para provar que o
 * cadastro não abre sessão.
 */
const { register, login } = vi.hoisted(() => ({ register: vi.fn(), login: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ register, login }));

import SignUp from "./SignUp";
import { PASSWORD_RULE } from "../../account-utils/account-rules";

const onNavigate = vi.fn();

function input(label: string): HTMLInputElement {
  const element = screen.getByLabelText(label);
  if (!(element instanceof HTMLInputElement)) throw new Error(`${label} não é um input.`);
  return element;
}

function fill(label: string, value: string) {
  fireEvent.change(input(label), { target: { value } });
}

beforeEach(() => {
  register.mockReset();
  login.mockReset();
  onNavigate.mockReset();
  render(createElement(SignUp, { onNavigate }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("SignUp", () => {
  it("com 201 abre o Entrar com o e-mail preenchido, sem entrar na conta", async () => {
    vi.useFakeTimers();
    register.mockResolvedValue({ ok: true });
    fill("Nome completo", "Ana Souza");
    fill("E-mail", "ana@email.com");
    fill("Senha", "Senha1!a");
    fireEvent.submit(input("Senha").form as HTMLFormElement);
    await act(async () => {
      await Promise.resolve();
    });

    expect(register).toHaveBeenCalledWith("Ana Souza", "ana@email.com", "Senha1!a");
    expect(onNavigate).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(onNavigate).toHaveBeenCalledWith("signIn", "ana@email.com");
    expect(login).not.toHaveBeenCalled();
  });

  it("ao sair da senha mostra o que falta, e o erro some quando ela passa a cumprir", () => {
    fill("Senha", "abc");
    fireEvent.blur(input("Senha"));

    expect(screen.getByRole("alert").textContent).toBe(
      "A senha precisa ter pelo menos 8 caracteres e uma letra maiúscula, um número e um símbolo.",
    );
    expect(input("Senha").getAttribute("aria-invalid")).toBe("true");

    fireEvent.input(input("Senha"), { target: { value: "Senha1!a" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input("Senha").getAttribute("aria-invalid")).toBeNull();
  });

  it("passar por um campo vazio com o Tab não acusa erro", () => {
    fireEvent.blur(input("Senha"));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(PASSWORD_RULE)).toBeTruthy();
  });
});
