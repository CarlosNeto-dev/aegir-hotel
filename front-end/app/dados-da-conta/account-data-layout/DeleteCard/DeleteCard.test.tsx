// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));
/* Sem cortina montada (como no jsdom): a troca de página segue direto pelo router. */
vi.mock("@/app/_shared/lib/section-nav", () => ({ curtainTo: () => false, followWithCurtain: () => undefined }));

const { deleteAccount, auth, router, bookings } = vi.hoisted(() => ({
  deleteAccount: vi.fn(),
  auth: { forgetSession: vi.fn() },
  router: { replace: vi.fn() },
  bookings: { data: [] as { id: string; status: string }[] | null },
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({ deleteAccount }));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({ useAuth: () => auth }));
vi.mock("@/app/_shared/lib/api/hooks/useBookings", () => ({ useBookings: () => bookings }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

import { FAILED_MS, FAREWELL_MS, HOLD_MS } from "../delete-hold";
import DeleteCard from "./DeleteCard";

const FACTS = [
  "Você perde o acesso e sai de todos os aparelhos.",
  "Apagamos a senha, a foto, a capa, a frase e os Ajustes.",
  "O hotel mantém seu nome, e-mail e o histórico das suas reservas.",
];

/* A página em miniatura: guarda o "aberto" como a AccountDataMain. */
function Harness({ tv }: { tv: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <ul>
      <DeleteCard open={open} hidden={false} tv={tv} onOpenChange={setOpen} />
    </ul>
  );
}

function openCard(tv = false) {
  render(<Harness tv={tv} />);
  fireEvent.click(screen.getByRole("button", { name: "Excluir a conta" }));
}

/* A pílula: o nome dela muda com o estado ("Segure…", "Conta excluída"). */
function pill() {
  return document.querySelector<HTMLButtonElement>("button[data-state]")!;
}

/* Segura Enter o tempo todo e deixa a resposta da API chegar. */
async function holdToDelete() {
  fireEvent.keyDown(pill(), { key: "Enter" });
  await act(async () => {
    vi.advanceTimersByTime(HOLD_MS);
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  bookings.data = [];
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("DeleteCard", () => {
  it("fechado, é o 04 · Excluir conta, com o botão Excluir", () => {
    render(<Harness tv={false} />);

    expect(screen.getByRole("heading", { name: "Excluir conta" }).textContent).toBe("04 · Excluir conta");
    expect(screen.getByRole("listitem").getAttribute("data-tone")).toBe("danger");
  });

  it("aberto, diz os três fatos, nesta ordem, e nada de 'apagamos seus dados'", () => {
    openCard();

    const items = screen.getAllByRole("listitem").slice(1).map((item) => item.textContent);
    expect(items).toEqual(FACTS);
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/apagamos seus dados|anonimizamos|removemos tudo/i);
    expect(screen.getByLabelText("Senha atual")).toBeTruthy();
    expect(pill().textContent).toContain("Sem volta");
    expect(pill().textContent).toContain("Segure para excluir");
    const [gesture] = (pill().getAttribute("aria-describedby") ?? "").split(" ");
    expect(document.getElementById(gesture)?.textContent).toBe(
      "Segure o botão, ou Enter ou Espaço, por 2 segundos. Soltar antes não exclui.",
    );
  });

  it("sem a senha, a pílula já diz antes do gesto que ela falta; com a senha, o aviso sai", () => {
    openCard();

    const described = () =>
      (pill().getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent);
    expect(described()).toContain("Informe a senha para continuar.");
    expect(screen.getByText("Informe a senha para continuar.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });

    expect(described()).not.toContain("Informe a senha para continuar.");
    expect(screen.queryByText("Informe a senha para continuar.")).toBeNull();
  });

  it("com reservas não pagas na lista, diz quantas serão canceladas; sem elas, nada", () => {
    bookings.data = [
      { id: "a", status: "PENDENTE" },
      { id: "b", status: "CONFIRMADA" },
      { id: "c", status: "PENDENTE" },
    ];
    openCard();
    expect(screen.getByText("Você tem 2 reservas não pagas; elas serão canceladas.")).toBeTruthy();
    cleanup();

    bookings.data = [{ id: "b", status: "CONFIRMADA" }];
    openCard();
    expect(screen.queryByText(/reservas? não pagas?/)).toBeNull();
  });

  it("segurar sem a senha pede a senha e não chama a API", async () => {
    openCard();
    await holdToDelete();

    expect(screen.getByText("Informe a senha atual.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it("excluída (204): a pílula diz, o site esquece a sessão e vai para o início sem deixar a página no histórico", async () => {
    deleteAccount.mockResolvedValue({ ok: true });
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });
    await holdToDelete();

    expect(deleteAccount).toHaveBeenCalledWith("Antiga#1");
    expect(pill().getAttribute("data-state")).toBe("done");
    expect(router.replace).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS);
    });
    expect(router.replace).toHaveBeenCalledWith("/");
    expect(auth.forgetSession).toHaveBeenCalledTimes(1);
  });

  it("senha errada (403): o aviso fica no campo, e a pessoa continua logada", async () => {
    deleteAccount.mockResolvedValue({
      ok: false,
      sessionEnded: false,
      blocked: false,
      errors: { currentPassword: "Senha atual incorreta." },
    });
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "errada" } });
    await holdToDelete();

    expect(screen.getByText("Senha atual incorreta.")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(auth.forgetSession).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("reserva paga por vir (409): a frase da API como veio e o caminho para Minhas reservas", async () => {
    const detail = "Você tem 1 reserva paga por vir: Suíte Falésia. Cancele-a antes de excluir a conta.";
    deleteAccount.mockResolvedValue({ ok: false, sessionEnded: false, blocked: true, errors: { form: detail } });
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });
    await holdToDelete();

    expect(screen.getByRole("alert").textContent).toBe(detail);
    expect(screen.getByRole("link", { name: "Ir para Minhas reservas" }).getAttribute("href")).toBe("/minhas-reservas");
    expect(auth.forgetSession).not.toHaveBeenCalled();
  });

  it("sessão terminada (401): a frase fica no cartão, sem esquecer a sessão nem sair da página", async () => {
    deleteAccount.mockResolvedValue({
      ok: false,
      sessionEnded: true,
      blocked: false,
      errors: { form: "Sua sessão terminou. Entre de novo para excluir a conta." },
    });
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });
    await holdToDelete();

    expect(screen.getByRole("alert").textContent).toBe("Sua sessão terminou. Entre de novo para excluir a conta.");
    act(() => {
      vi.advanceTimersByTime(FAREWELL_MS);
    });
    expect(auth.forgetSession).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("soltar antes do fim não chama a API", async () => {
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });

    fireEvent.keyDown(pill(), { key: "Enter" });
    await act(async () => {
      vi.advanceTimersByTime(HOLD_MS / 2);
    });
    fireEvent.keyUp(pill(), { key: "Enter" });
    await act(async () => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    expect(deleteAccount).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
  });

  it("um erro inesperado no envio devolve a pílula ao repouso e solta o cartão", async () => {
    deleteAccount.mockRejectedValue(new Error("quebrou"));
    openCard();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });
    await holdToDelete();

    expect(pill().getAttribute("data-state")).toBe("failed");
    expect(screen.getByRole("alert").textContent).toBe("Não foi possível excluir a conta agora. Tente de novo.");
    expect(auth.forgetSession).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(FAILED_MS);
    });
    expect(pill().getAttribute("data-state")).toBe("idle");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByLabelText("Senha atual")).toBeNull();
  });

  it("no computador há Mostrar e Cancelar; na TV, nenhum dos dois, e a pílula fala do OK", () => {
    openCard();
    expect(screen.getByRole("button", { name: /^Mostrar/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
    cleanup();

    openCard(true);
    expect(screen.queryByRole("button", { name: /^Mostrar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
    expect(pill().textContent).toContain("Segure OK para excluir");
  });
});
