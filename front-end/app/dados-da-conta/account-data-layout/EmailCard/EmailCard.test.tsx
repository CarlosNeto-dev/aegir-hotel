// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { requestEmailChange, auth } = vi.hoisted(() => ({
  requestEmailChange: vi.fn(),
  auth: { guest: { name: "Ana Lima", email: "ana@exemplo.com", createdAt: "2025-03-10T12:00:00Z" } },
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ requestEmailChange }));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({ useAuth: () => auth }));

import EmailCard from "./EmailCard";

/* A página em miniatura: guarda o "aberto" como a AccountDataMain. */
function Harness({ tv }: { tv: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <ul>
      <EmailCard open={open} hidden={false} tv={tv} onOpenChange={setOpen} />
    </ul>
  );
}

function openCard(tv = false) {
  render(<Harness tv={tv} />);
  fireEvent.click(screen.getByRole("button", { name: "Alterar o e-mail" }));
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function send() {
  return screen.getByRole("button", { name: "Enviar o link" });
}

/*
 * O "deu certo" fica na tela um instante (successDelay) e o cartão fecha com
 * um timer: o relógio falso anda esse tempo de uma vez, sem depender da
 * velocidade da máquina.
 */
const FAKE_TIMERS: Parameters<typeof vi.useFakeTimers>[0] = {
  toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
};

async function later(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("EmailCard", () => {
  it("fechado, mostra o e-mail de hoje como 02", () => {
    render(<Harness tv={false} />);

    expect(screen.getByRole("heading", { name: "E-mail" }).textContent).toBe("02 · E-mail");
    expect(screen.getByText("ana@exemplo.com")).toBeTruthy();
  });

  it("aberto, o foco vai para o novo e-mail, que é um campo de e-mail, e o aviso diz o que acontece", () => {
    openCard();

    const field = screen.getByLabelText("Novo e-mail") as HTMLInputElement;
    expect(document.activeElement).toBe(field);
    expect(field.type).toBe("email");
    expect(field.value).toBe("");
    expect(screen.getByLabelText("Senha atual")).toBeTruthy();
    expect(
      screen.getByText(
        "Vamos mandar um link para o novo endereço. Até você abrir esse link, o e-mail atual continua sendo o seu acesso.",
      ),
    ).toBeTruthy();
  });

  it("enviar vazio diz o que falta nos dois campos, sem chamar a API", () => {
    openCard();
    fireEvent.click(send());

    expect(screen.getByText("Informe o novo e-mail.")).toBeTruthy();
    expect(screen.getByText("Informe a senha atual.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Novo e-mail"));
    expect(requestEmailChange).not.toHaveBeenCalled();
  });

  it("um e-mail sem formato pede o formato; o de hoje avisa que já é o seu", () => {
    openCard();
    type("Senha atual", "Antiga#1");

    type("Novo e-mail", "ana@");
    fireEvent.click(send());
    expect(screen.getByText("Digite um e-mail válido, como voce@email.com.")).toBeTruthy();

    type("Novo e-mail", " ANA@exemplo.com ");
    fireEvent.click(send());
    expect(screen.getByText("Esse já é o seu e-mail.")).toBeTruthy();
    expect(requestEmailChange).not.toHaveBeenCalled();
  });

  it("senha atual errada (403) aparece no campo dela e o cartão continua aberto", async () => {
    requestEmailChange.mockResolvedValue({
      ok: false,
      sessionEnded: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
    openCard();
    type("Novo e-mail", "nova@exemplo.com");
    type("Senha atual", "errada");
    fireEvent.click(send());

    await waitFor(() => expect(screen.getByText("Senha atual incorreta.")).toBeTruthy());
    expect(requestEmailChange).toHaveBeenCalledWith("nova@exemplo.com", "errada");
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
  });

  it("sessão encerrada (401) aparece como aviso do formulário", async () => {
    requestEmailChange.mockResolvedValue({
      ok: false,
      sessionEnded: true,
      errors: { form: "Sua sessão terminou. Entre de novo para salvar." },
    });
    openCard();
    type("Novo e-mail", "nova@exemplo.com");
    type("Senha atual", "Antiga#1");
    fireEvent.click(send());

    await waitFor(() => expect(screen.getByText("Sua sessão terminou. Entre de novo para salvar.")).toBeTruthy());
  });

  it("pedido aceito (204), o cartão fecha, o e-mail de hoje fica e o aviso diz onde olhar", async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    requestEmailChange.mockResolvedValue({ ok: true });
    openCard();
    type("Novo e-mail", " nova@exemplo.com ");
    type("Senha atual", "Antiga#1");
    fireEvent.click(send());

    await later(3000);
    expect(screen.getByRole("status").textContent).toBe(
      "Se nova@exemplo.com puder ser usado, o link chega lá e vale por 30 minutos. Até lá, o e-mail atual continua valendo.",
    );
    expect(screen.queryByLabelText("Novo e-mail")).toBeNull();
    expect(screen.getByText("ana@exemplo.com")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Alterar o e-mail" }));
  });

  it("um envio de cada vez: o segundo clique enquanto espera não chama a API de novo", async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    let finish: (value: { ok: true }) => void = () => {};
    requestEmailChange.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    openCard();
    type("Novo e-mail", "nova@exemplo.com");
    type("Senha atual", "Antiga#1");
    /* Esperando, o botão passa a se chamar "Enviando…" (não "Salvando…": nada foi salvo ainda). */
    const button = send();
    fireEvent.click(button);
    fireEvent.click(button);

    expect(requestEmailChange).toHaveBeenCalledTimes(1);
    expect(button.textContent).toContain("Enviando…");
    finish({ ok: true });
    await later(3000);
    expect(screen.getByRole("status").textContent).not.toBe("");
    expect(requestEmailChange).toHaveBeenCalledTimes(1);
  });

  it("no computador há Mostrar e Cancelar; na TV, nenhum dos dois", () => {
    openCard();
    expect(screen.getByRole("button", { name: /^Mostrar/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    cleanup();

    openCard(true);
    expect(screen.queryByRole("button", { name: /^Mostrar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
  });
});
