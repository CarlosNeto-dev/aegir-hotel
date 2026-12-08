// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Com a suíte inteira rodando (40 arquivos em paralelo no container), o
// jsdom às vezes passa de 1 s para mostrar a resposta da API: os find* e o
// waitFor esperam até 3 s, como no ForgotPassword.test.tsx.
configure({ asyncUtilTimeout: 3000 });

const { resetPassword, openAccountView } = vi.hoisted(() => ({
  resetPassword: vi.fn(),
  openAccountView: vi.fn(),
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ resetPassword }));
vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({
  usePanels: () => ({ openAccountView }),
}));

import ResetPasswordMain from "./ResetPasswordMain";

function getInput(label: string): HTMLInputElement {
  const element = screen.getByLabelText(label);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`O campo "${label}" não é um input.`);
  }
  return element;
}

function getForm(): HTMLFormElement {
  const form = getInput("Nova senha").form;
  if (!form) throw new Error("O formulário não foi encontrado.");
  return form;
}

function fillPasswords(password: string, confirmation = password) {
  fireEvent.change(getInput("Nova senha"), { target: { value: password } });
  fireEvent.change(getInput("Confirme a nova senha"), {
    target: { value: confirmation },
  });
}

beforeEach(() => {
  resetPassword.mockReset();
  openAccountView.mockReset();
  window.history.replaceState(
    null,
    "",
    "/redefinir-senha?origem=email#token=link-token",
  );
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("ResetPasswordMain", () => {
  it("limpa o fragmento sem perder o token em memória nem a query string", async () => {
    resetPassword.mockResolvedValue({ ok: true });
    render(createElement(ResetPasswordMain));

    await screen.findByLabelText("Nova senha");
    expect(window.location.pathname).toBe("/redefinir-senha");
    expect(window.location.search).toBe("?origem=email");
    expect(window.location.hash).toBe("");

    fillPasswords("Senha-forte1");
    fireEvent.submit(getForm());

    const successMessage = await screen.findByRole("status");
    expect(resetPassword).toHaveBeenCalledWith("link-token", "Senha-forte1");
    // O foco vem num useEffect, que o React pode rodar um pouco depois de a
    // mensagem aparecer no DOM: espera em vez de conferir na hora.
    await waitFor(() => expect(document.activeElement).toBe(successMessage));
  });

  it("um reload sem o fragmento ainda tem o token (guardado na aba); trocada a senha, ele some", async () => {
    resetPassword.mockResolvedValue({ ok: true });
    const first = render(createElement(ResetPasswordMain));
    await screen.findByLabelText("Nova senha");
    first.unmount();

    window.history.replaceState(null, "", "/redefinir-senha");
    render(createElement(ResetPasswordMain));
    await screen.findByLabelText("Nova senha");

    fillPasswords("Senha-forte1");
    fireEvent.submit(getForm());
    await screen.findByRole("status");
    expect(resetPassword).toHaveBeenCalledWith("link-token", "Senha-forte1");
    expect(window.sessionStorage.getItem("aegir:reset-token")).toBeNull();
  });

  it("no Strict Mode (efeito rodando duas vezes) continua com o token do link", async () => {
    resetPassword.mockResolvedValue({ ok: true });
    render(createElement(StrictMode, null, createElement(ResetPasswordMain)));

    await screen.findByLabelText("Nova senha");
    expect(
      screen.queryByText("Token de recuperação inválido ou expirado."),
    ).toBeNull();
    expect(window.location.hash).toBe("");

    fillPasswords("Senha#123");
    fireEvent.submit(getForm());
    await screen.findByText(
      "Sua senha foi trocada. Agora entre com a nova senha.",
    );
    expect(resetPassword).toHaveBeenCalledWith("link-token", "Senha#123");
  });

  it("usa validação própria e não corta uma senha acima de 128 caracteres", async () => {
    render(createElement(ResetPasswordMain));

    await screen.findByLabelText("Nova senha");
    const password = getInput("Nova senha");
    const confirmation = getInput("Confirme a nova senha");
    const form = getForm();
    const tooLong = `A1!${"a".repeat(126)}`;

    expect(form.noValidate).toBe(true);
    expect(password.getAttribute("maxlength")).toBeNull();
    expect(confirmation.getAttribute("maxlength")).toBeNull();

    fillPasswords(tooLong);
    fireEvent.submit(form);

    expect(password.value).toBe(tooLong);
    await screen.findByText("A senha pode ter no máximo 128 caracteres.");
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("move o foco para a mensagem quando a API rejeita o token", async () => {
    resetPassword.mockResolvedValue({ ok: false, tokenRejected: true });
    render(createElement(ResetPasswordMain));

    await screen.findByLabelText("Nova senha");
    fillPasswords("Senha-forte1");
    fireEvent.submit(getForm());

    const errorMessage = await screen.findByRole("alert");
    expect(errorMessage.textContent).toBe(
      "Token de recuperação inválido ou expirado.",
    );
    await waitFor(() => expect(document.activeElement).toBe(errorMessage));
  });

  it("mantém o token em memória após um 422 para permitir corrigir a senha", async () => {
    resetPassword
      .mockResolvedValueOnce({
        ok: false,
        tokenRejected: false,
        errors: { password: "A senha não atende à política." },
      })
      .mockResolvedValueOnce({ ok: true });
    render(createElement(ResetPasswordMain));

    await screen.findByLabelText("Nova senha");
    fillPasswords("Senha-forte1");
    fireEvent.submit(getForm());
    await screen.findByText("A senha não atende à política.");

    fillPasswords("Senha-forte2");
    fireEvent.submit(getForm());
    await screen.findByRole("status");

    expect(resetPassword).toHaveBeenNthCalledWith(
      1,
      "link-token",
      "Senha-forte1",
    );
    expect(resetPassword).toHaveBeenNthCalledWith(
      2,
      "link-token",
      "Senha-forte2",
    );
  });
});
