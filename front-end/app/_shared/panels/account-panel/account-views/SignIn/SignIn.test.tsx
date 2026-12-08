// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Só o login da sessão é falso: o resto do formulário roda de verdade. */
const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));

vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ signIn }),
}));

import SignIn from "./SignIn";

const onNavigate = vi.fn();
const onHold = vi.fn();

function input(label: string): HTMLInputElement {
  const element = screen.getByLabelText(label);
  if (!(element instanceof HTMLInputElement)) throw new Error(`${label} não é um input.`);
  return element;
}

function submit(email: string, password: string) {
  fireEvent.change(input("E-mail"), { target: { value: email } });
  fireEvent.change(input("Senha"), { target: { value: password } });
  const form = input("E-mail").form;
  if (!form) throw new Error("O formulário não foi encontrado.");
  fireEvent.submit(form);
}

/* Deixa a promessa do signIn resolver e o React aplicar o resultado. */
async function settle() {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  signIn.mockReset();
  onNavigate.mockReset();
  onHold.mockReset();
  render(createElement(SignIn, { onNavigate, onHold }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("SignIn", () => {
  it("com a combinação recusada diz só a frase genérica e marca os dois campos", async () => {
    signIn.mockResolvedValue({ message: "Credenciais inválidas.", credentials: true });
    submit("voce@email.com", "Errada1!");
    await settle();

    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts).toEqual(["E-mail ou senha incorretos."]);
    expect(input("E-mail").getAttribute("aria-invalid")).toBe("true");
    expect(input("Senha").getAttribute("aria-invalid")).toBe("true");
  });

  it("com e-mail inválido e senha vazia não chama a API e foca o primeiro campo marcado", () => {
    submit("voce@email", "");

    expect(signIn).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input("E-mail"));
    expect(input("E-mail").getAttribute("aria-invalid")).toBe("true");
    expect(input("Senha").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Atenção: confira os campos marcados.");
  });

  it("segura a tela enquanto envia e só a solta quando a API recusa", async () => {
    let answer: (value: unknown) => void = () => undefined;
    signIn.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    submit("voce@email.com", "Senha1!a");

    expect(onHold).toHaveBeenCalledTimes(1);
    expect(onHold).toHaveBeenLastCalledWith(true);
    expect(signIn).toHaveBeenCalledWith("voce@email.com", "Senha1!a");

    await act(async () => answer({ message: "Sem conexão.", credentials: false }));
    expect(onHold).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("alert").textContent).toBe("Sem conexão.");
  });

  it("depois de entrar, só muda de tela quando o check termina", async () => {
    vi.useFakeTimers();
    signIn.mockResolvedValue(null);
    submit("voce@email.com", "Senha1!a");
    await settle();

    expect(onHold).toHaveBeenLastCalledWith(true);
    expect(onNavigate).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(onNavigate).toHaveBeenCalledWith("signedIn");
  });
});
