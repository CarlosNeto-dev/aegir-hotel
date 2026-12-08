// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));

const { confirmEmailChange, auth } = vi.hoisted(() => ({
  confirmEmailChange: vi.fn(),
  auth: { syncSession: vi.fn() },
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ confirmEmailChange }));
vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({ useAuth: () => auth }));

import ConfirmEmailMain from "./ConfirmEmailMain";

/* Abre a página como o link do e-mail: /confirmar-email#token=… */
function openLink(hash: string) {
  window.history.replaceState(null, "", `/confirmar-email${hash}`);
  render(
    <StrictMode>
      <ConfirmEmailMain />
    </StrictMode>,
  );
}

/* Aperta "Confirmar o e-mail" e espera a resposta. */
async function confirm(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Confirmar o e-mail" }));
  });
}

beforeEach(() => {
  auth.syncSession.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("ConfirmEmailMain", () => {
  it("abrir o link não confirma sozinho: pede o clique e tira o token da barra de endereço", () => {
    openLink("#token=abc.123");

    screen.getByRole("heading", { level: 1, name: "Confirmar e-mail" });
    screen.getByText("Confirme para o novo endereço passar a ser o acesso à sua conta.");
    screen.getByRole("button", { name: "Confirmar o e-mail" });
    expect(confirmEmailChange).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("");
  });

  it("confirmado (204), diz que mudou, atualiza a sessão deste aparelho e leva a Dados da conta", async () => {
    confirmEmailChange.mockResolvedValue({ ok: true });
    openLink("#token=abc.123");
    await confirm();

    expect(confirmEmailChange).toHaveBeenCalledWith("abc.123");
    expect(confirmEmailChange).toHaveBeenCalledTimes(1);
    const done = screen.getByText("E-mail alterado.");
    expect(document.activeElement).toBe(done);
    screen.getByText("Daqui em diante, entre com o e-mail novo.");
    expect(auth.syncSession).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Ver dados da conta" }).getAttribute("href")).toBe("/dados-da-conta");
    expect(screen.queryByRole("button", { name: "Confirmar o e-mail" })).toBeNull();
  });

  it("link inválido ou vencido (400): explica e manda pedir outro, sem botão que não faria nada", async () => {
    confirmEmailChange.mockResolvedValue({ ok: false, reason: "invalid" });
    openLink("#token=velho");
    await confirm();

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Este link não vale mais: ele vence em 30 minutos e só funciona uma vez.");
    expect(document.activeElement).toBe(alert);
    screen.getByText("Peça outro no cartão E-mail, em Dados da conta.");
    expect(screen.getByRole("link", { name: "Ir para Dados da conta" }).getAttribute("href")).toBe("/dados-da-conta");
    expect(screen.queryByRole("button", { name: "Confirmar o e-mail" })).toBeNull();
    expect(auth.syncSession).not.toHaveBeenCalled();
  });

  it("e-mail que outra conta pegou (409): a frase da API e o caminho para escolher outro", async () => {
    confirmEmailChange.mockResolvedValue({ ok: false, reason: "taken", message: "E-mail já cadastrado." });
    openLink("#token=abc.123");
    await confirm();

    expect(screen.getByRole("alert").textContent).toBe("E-mail já cadastrado.");
    screen.getByText("Esse endereço já é de outra conta. Peça a troca para outro e-mail, em Dados da conta.");
    screen.getByRole("link", { name: "Ir para Dados da conta" });
    expect(screen.queryByRole("button", { name: "Confirmar o e-mail" })).toBeNull();
  });

  it("rede caída: o aviso aparece e o botão continua, para tentar de novo", async () => {
    confirmEmailChange.mockResolvedValueOnce({
      ok: false,
      reason: "failed",
      message: "Sem conexão com o servidor. Tente de novo.",
    });
    openLink("#token=abc.123");
    await confirm();

    expect(screen.getByRole("alert").textContent).toBe("Sem conexão com o servidor. Tente de novo.");

    confirmEmailChange.mockResolvedValueOnce({ ok: true });
    await confirm();
    expect(confirmEmailChange).toHaveBeenCalledTimes(2);
    expect(confirmEmailChange).toHaveBeenLastCalledWith("abc.123");
    screen.getByText("E-mail alterado.");
  });

  it("um reload depois de o token sair do endereço ainda confirma (o token fica na aba)", async () => {
    confirmEmailChange.mockResolvedValue({ ok: true });
    openLink("#token=abc.123");
    cleanup();

    openLink("");
    screen.getByRole("button", { name: "Confirmar o e-mail" });
    await confirm();
    expect(confirmEmailChange).toHaveBeenCalledWith("abc.123");
  });

  it("sem token no link: diz que está incompleto e não chama a API", () => {
    openLink("");

    expect(screen.getByRole("alert").textContent).toBe("Link incompleto. Abra de novo o link que chegou no e-mail novo.");
    screen.getByRole("link", { name: "Ir para Dados da conta" });
    expect(screen.queryByRole("button", { name: "Confirmar o e-mail" })).toBeNull();
    expect(confirmEmailChange).not.toHaveBeenCalled();
  });

  it("um envio de cada vez: o segundo clique enquanto espera não chama a API de novo", async () => {
    let answer: (value: { ok: true }) => void = () => {};
    confirmEmailChange.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    openLink("#token=abc.123");
    const button = screen.getByRole("button", { name: "Confirmar o e-mail" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(confirmEmailChange).toHaveBeenCalledTimes(1);
    expect(button.textContent).toBe("Confirmando…");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    await act(async () => {
      answer({ ok: true });
    });
  });
});
