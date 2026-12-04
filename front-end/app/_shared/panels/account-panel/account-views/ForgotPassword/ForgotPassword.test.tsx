// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requestPasswordReset } = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({
  requestPasswordReset,
}));

import ForgotPassword from "./ForgotPassword";

const onNavigate = vi.fn();

function getEmailInput(): HTMLInputElement {
  const element = screen.getByLabelText("E-mail da conta");
  if (!(element instanceof HTMLInputElement)) {
    throw new Error("O campo de e-mail não é um input.");
  }
  return element;
}

function submitEmail(value: string) {
  const input = getEmailInput();
  fireEvent.change(input, { target: { value } });
  if (!input.form) throw new Error("O formulário não foi encontrado.");
  fireEvent.submit(input.form);
}

beforeEach(() => {
  requestPasswordReset.mockReset();
  onNavigate.mockReset();
  render(createElement(ForgotPassword, { onNavigate }));
});

afterEach(() => {
  cleanup();
});

describe("ForgotPassword", () => {
  it("desliga a validação do navegador para mostrar a mensagem do site", () => {
    expect(getEmailInput().form?.noValidate).toBe(true);
  });

  it("pede o e-mail quando o campo está vazio, sem chamar a API", () => {
    submitEmail("   ");

    expect(screen.getByRole("alert").textContent).toBe("Informe o e-mail.");
    expect(getEmailInput().getAttribute("aria-invalid")).toBe("true");
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("explica o formato quando o e-mail é inválido, sem chamar a API", () => {
    submitEmail("voce@email");

    expect(screen.getByRole("alert").textContent).toBe(
      "Digite um e-mail válido, como voce@email.com.",
    );
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it("limpa o erro do campo assim que a pessoa volta a digitar", () => {
    submitEmail("");
    fireEvent.change(getEmailInput(), { target: { value: "v" } });

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("vai para a tela de e-mail enviado quando a API responde 204", async () => {
    requestPasswordReset.mockResolvedValue({ ok: true });
    submitEmail(" voce@email.com ");

    // O check se desenha e fica um instante antes de a tela mudar (~1 s).
    await vi.waitFor(() => expect(onNavigate).toHaveBeenCalledWith("emailSent"), { timeout: 3000 });
    expect(requestPasswordReset).toHaveBeenCalledWith("voce@email.com");
  });

  it("mostra a mensagem do pedido que falhou e destrava o botão", async () => {
    requestPasswordReset.mockResolvedValue({
      ok: false,
      message: "Sem conexão com o servidor. Tente de novo.",
    });
    submitEmail("voce@email.com");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Sem conexão com o servidor. Tente de novo.",
    );
    expect(screen.getByRole("button", { name: "Enviar link" })).toHaveProperty(
      "disabled",
      false,
    );
  });
});
