// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { api } = vi.hoisted(() => ({
  api: {
    fetchSessionUser: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    changeName: vi.fn(),
  },
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => api);

import AuthProvider, { useAuth } from "@/app/_shared/auth/AuthProvider/AuthProvider";
import NameCard from "./NameCard";

const USER = {
  id: "0b6f6f0e-0000-4000-8000-000000000001",
  nome: "Ana Lima",
  email: "ana@exemplo.com",
  criado_em: "2025-03-10T12:00:00Z",
  atualizado_em: "2025-03-10T12:00:00Z",
};

/* Outro lugar do site que lê a sessão, no papel do header e do painel. */
function Elsewhere() {
  const { guest } = useAuth();
  return <p data-testid="elsewhere">{guest?.name ?? ""}</p>;
}

/* A página em miniatura: guarda o "aberto" como a AccountDataMain. */
function Harness({ tv }: { tv: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Elsewhere />
      <ul data-testid="cards">
        <NameCard open={open} hidden={false} tv={tv} onOpenChange={setOpen} />
      </ul>
    </>
  );
}

async function renderCard(tv = false) {
  render(
    <AuthProvider>
      <Harness tv={tv} />
    </AuthProvider>,
  );
  await screen.findByRole("button", { name: "Alterar o nome" });
  return within(screen.getByTestId("cards"));
}

function openCard() {
  fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
  return screen.getByRole("textbox", { name: "Nome" }) as HTMLInputElement;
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

beforeEach(() => {
  localStorage.setItem("session", "1");
  api.fetchSessionUser.mockResolvedValue(USER);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("NameCard", () => {
  it("fechado, mostra o rótulo numerado e o nome de hoje", async () => {
    const card = await renderCard();

    expect(card.getByRole("heading", { name: "Nome" }).textContent).toBe("01 · Nome");
    expect(card.getByText("Ana Lima")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Alterar o nome" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("aberto, traz o nome de hoje num campo com rótulo visível e o foco nele", async () => {
    await renderCard();
    const input = openCard();

    expect(input.value).toBe("Ana Lima");
    expect(document.activeElement).toBe(input);
    expect(screen.getByRole("button", { name: "Fechar" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("recusa menos de 3 caracteres sem os espaços das pontas, sem chamar a API", async () => {
    await renderCard();
    fireEvent.change(openCard(), { target: { value: "  An  " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar o nome" }));

    expect(screen.getByRole("alert").textContent).toBe("O nome precisa ter pelo menos 3 caracteres.");
    expect(screen.getByRole("textbox", { name: "Nome" }).getAttribute("aria-invalid")).toBe("true");
    expect(api.changeName).not.toHaveBeenCalled();
  });

  it("salvo, o nome novo aparece no cartão e no resto do site sem recarregar", async () => {
    api.changeName.mockResolvedValue({ ok: true, user: { ...USER, nome: "Ana Souza" } });
    const card = await renderCard();
    vi.useFakeTimers(FAKE_TIMERS);
    fireEvent.change(openCard(), { target: { value: " Ana Souza " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar o nome" }));

    await later(0);
    expect(screen.getByTestId("elsewhere").textContent).toBe("Ana Souza");
    expect(api.changeName).toHaveBeenCalledWith(" Ana Souza ");

    await later(3000);
    expect(screen.getByRole("status").textContent).toBe("Nome salvo.");
    const toggle = screen.getByRole("button", { name: "Alterar o nome" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
    expect(card.getByText("Ana Souza")).toBeTruthy();
    expect(api.fetchSessionUser).toHaveBeenCalledTimes(1);
  });

  it("mostra a recusa da API no campo e continua aberto", async () => {
    api.changeName.mockResolvedValue({ ok: false, sessionEnded: false, errors: { name: "Nome inválido." } });
    await renderCard();
    fireEvent.change(openCard(), { target: { value: "Ana Souza" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar o nome" }));

    expect((await screen.findByRole("alert")).textContent).toBe("Nome inválido.");
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeTruthy();
    expect(screen.getByTestId("elsewhere").textContent).toBe("Ana Lima");
  });

  it("Cancelar fecha sem salvar e devolve o foco ao Alterar", async () => {
    await renderCard();
    fireEvent.change(openCard(), { target: { value: "Outro Nome" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Alterar o nome" }));
    expect(api.changeName).not.toHaveBeenCalled();
  });

  it("Esc fecha sem salvar", async () => {
    await renderCard();
    fireEvent.keyDown(openCard(), { key: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
    expect(api.changeName).not.toHaveBeenCalled();
  });

  it("na TV não há Cancelar: quem cancela é o Voltar", async () => {
    await renderCard(true);
    openCard();

    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
    expect(screen.getByRole("button", { name: "Salvar o nome" })).toBeTruthy();
  });
});
