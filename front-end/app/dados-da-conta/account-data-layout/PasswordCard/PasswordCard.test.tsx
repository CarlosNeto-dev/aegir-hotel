// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { changePassword } = vi.hoisted(() => ({ changePassword: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ changePassword }));

import PasswordCard from "./PasswordCard";

/* A página em miniatura: guarda o "aberto" como a AccountDataMain. */
function Harness({ tv }: { tv: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <ul>
      <PasswordCard open={open} hidden={false} tv={tv} onOpenChange={setOpen} />
    </ul>
  );
}

function openCard(tv = false) {
  render(<Harness tv={tv} />);
  fireEvent.click(screen.getByRole("button", { name: "Alterar a senha" }));
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function save() {
  return screen.getByRole("button", { name: "Salvar a nova senha" });
}

/* O item da lista de regras pelo texto dele. */
function rule(label: string) {
  return screen.getByText(label).closest("li") as HTMLLIElement;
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

describe("PasswordCard", () => {
  it("fechado, mostra só pontos (a senha nunca vem da API)", () => {
    render(<Harness tv={false} />);

    expect(screen.getByRole("heading", { name: "Senha" }).textContent).toBe("03 · Senha");
    expect(screen.getByText("Senha guardada")).toBeTruthy();
  });

  it("aberto, os dois campos têm rótulo visível e o foco vai para a senha atual", () => {
    openCard();

    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(screen.getByLabelText("Nova senha")).toBeTruthy();
    expect(screen.getByText("O link de recuperação que estiver aberto deixa de valer.")).toBeTruthy();
  });

  it("a lista de regras se marca ao vivo e o salvar só acende com a nova senha válida", () => {
    openCard();
    expect(save().getAttribute("aria-disabled")).toBe("true");

    type("Nova senha", "Milos2026");
    expect(rule("De 8 a 128 caracteres").hasAttribute("data-ok")).toBe(true);
    expect(rule("Uma letra maiúscula").hasAttribute("data-ok")).toBe(true);
    expect(rule("Um número").hasAttribute("data-ok")).toBe(true);
    expect(rule("Um símbolo (como ! ou #)").hasAttribute("data-ok")).toBe(false);
    expect(save().getAttribute("aria-disabled")).toBe("true");

    type("Nova senha", "Milos2026!");
    expect(rule("Um símbolo (como ! ou #)").hasAttribute("data-ok")).toBe(true);
    expect(save().getAttribute("aria-disabled")).toBeNull();
  });

  it("a nova senha lê a frase inteira da regra como descrição", () => {
    openCard();
    const describedBy = screen.getByLabelText("Nova senha").getAttribute("aria-describedby") ?? "";

    expect(document.getElementById(describedBy)?.textContent).toMatch(/^De 8 a 128 caracteres, com ao menos/);
  });

  it("enviar antes da hora diz o que falta, sem chamar a API", () => {
    openCard();
    type("Nova senha", "abc");
    fireEvent.click(save());

    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);
    expect(alerts).toContain("Informe a senha atual.");
    expect(alerts).toContain(
      "A senha precisa ter pelo menos 8 caracteres e uma letra maiúscula, um número e um símbolo.",
    );
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("nova senha vazia pede a nova senha (o 'Crie uma senha.' é do cadastro)", () => {
    openCard();
    type("Senha atual", "Antiga#1");
    fireEvent.click(save());

    expect(screen.getByRole("alert").textContent).toBe("Informe a nova senha.");
    expect(document.activeElement).toBe(screen.getByLabelText("Nova senha"));

    type("Nova senha", "a");
    type("Nova senha", "");
    expect(screen.getByRole("alert").textContent).toBe("Informe a nova senha.");
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("senha atual errada (403) aparece no campo dela e o cartão continua aberto", async () => {
    changePassword.mockResolvedValue({
      ok: false,
      sessionEnded: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
    openCard();
    type("Senha atual", "errada");
    type("Nova senha", "Milos2026!");
    fireEvent.click(save());

    expect((await screen.findByRole("alert")).textContent).toBe("Senha atual incorreta.");
    expect(changePassword).toHaveBeenCalledWith("errada", "Milos2026!");
    expect(screen.getByLabelText("Senha atual").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(screen.queryByText(/sessão terminou/)).toBeNull();
  });

  it("sessão encerrada (401) aparece como aviso do formulário", async () => {
    changePassword.mockResolvedValue({
      ok: false,
      sessionEnded: true,
      errors: { form: "Sua sessão terminou. Entre de novo para salvar." },
    });
    openCard();
    type("Senha atual", "Antiga#1");
    type("Nova senha", "Milos2026!");
    fireEvent.click(save());

    expect((await screen.findByRole("alert")).textContent).toBe("Sua sessão terminou. Entre de novo para salvar.");
  });

  it("trocada (204), o cartão fecha e diz que a sessão continua", async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    changePassword.mockResolvedValue({ ok: true });
    openCard();
    type("Senha atual", "Antiga#1");
    type("Nova senha", "Milos2026!");
    fireEvent.click(save());

    await later(3000);
    expect(screen.getByRole("status").textContent).toBe("Senha trocada. A sua sessão continua neste aparelho.");
    expect(screen.queryByLabelText("Senha atual")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Alterar a senha" }));
  });

  it("um envio de cada vez: o segundo clique enquanto espera não chama a API de novo", async () => {
    let answer: (value: unknown) => void = () => {};
    changePassword.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    openCard();
    type("Senha atual", "Antiga#1");
    type("Nova senha", "Milos2026!");
    /* Esperando, o botão passa a se chamar "Salvando…": guarda a referência. */
    const button = save();
    fireEvent.click(button);
    fireEvent.click(button);

    expect(changePassword).toHaveBeenCalledTimes(1);
    expect(button.textContent).toContain("Salvando…");
    expect(screen.getByRole("button", { name: /Cancelar/ }).getAttribute("aria-disabled")).toBe("true");
    answer({ ok: false, sessionEnded: false, errors: { form: "x" } });
    await screen.findByRole("alert");
  });

  it("no computador há Mostrar e Cancelar; na TV, nenhum dos dois", () => {
    openCard();
    expect(screen.getByRole("button", { name: "Mostrar senha atual" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    cleanup();

    openCard(true);
    expect(screen.queryByRole("button", { name: /^Mostrar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
  });

  it("Mostrar revela a senha digitada", () => {
    openCard();
    const input = screen.getByLabelText("Nova senha");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar nova senha" }));

    expect(input.getAttribute("type")).toBe("text");
    expect(screen.getByRole("button", { name: "Mostrar nova senha" }).getAttribute("aria-pressed")).toBe("true");
  });
});
