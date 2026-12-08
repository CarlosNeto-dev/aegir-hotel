// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Sem cortina montada (como no jsdom): a troca de página segue direto pelo router. */
vi.mock("@/app/_shared/lib/section-nav", () => ({ curtainTo: () => false, followWithCurtain: () => undefined }));

const { auth, panels, device, router } = vi.hoisted(() => ({
  auth: {
    guest: null as { name: string; email: string; createdAt: string } | null,
    status: "ready" as "ready" | "loading",
    changeName: vi.fn(),
  },
  panels: { layer: null as string | null, openAccountView: vi.fn() },
  device: { tv: false },
  router: { push: vi.fn() },
}));

vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => auth,
}));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => panels,
}));
vi.mock("@/app/_shared/lib/device/useTvMode", () => ({
  useTvMode: () => device.tv,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));
/* O avatar do site lê o perfil na API; aqui ele não é o assunto. */
vi.mock("@/app/_shared/auth/GuestAvatar/GuestAvatar", async () => {
  const { createElement } = await import("react");
  return { default: () => createElement("span", { "data-testid": "avatar" }) };
});
vi.mock("@/app/_shared/lib/api/endpoints/auth", () => ({
  changePassword: vi.fn(),
  requestEmailChange: vi.fn(),
  deleteAccount: vi.fn(),
}));
/* O cartão 04 conta as reservas não pagas da lista; aqui ela vem vazia. */
vi.mock("@/app/_shared/lib/api/hooks/useBookings", () => ({ useBookings: () => ({ data: [] }) }));

import { deleteAccount } from "@/app/_shared/lib/api/endpoints/auth";
import { HOLD_MS } from "../delete-hold";
import AccountDataMain from "./AccountDataMain";

const ANA = { name: "Ana Lima", email: "ana@exemplo.com", createdAt: "2025-03-10T12:00:00Z" };

function toggle(name: string) {
  return screen.getByRole("button", { name });
}

/* Uma tecla do controle, para quem estiver com o foco (ou para a página). */
function press(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

function focusedText() {
  return document.activeElement?.textContent;
}

/*
 * O header da conta e a cápsula de Ajustes, como o layout os põe na página.
 * O "Menu" é o header do celular, escondido pelo CSS (caixa zerada); o
 * jsdom não mede nada, então os visíveis ganham uma caixa.
 */
function renderBar() {
  const header = document.createElement("div");
  header.setAttribute("data-site-header", "");
  header.innerHTML =
    '<header><a href="/">AEGIR</a><a href="/minhas-reservas">Minhas reservas</a>' +
    '<a href="/dados-da-conta" aria-current="page">Dados da conta</a>' +
    '<button type="button">Menu</button></header><button type="button">Conta</button>';
  const capsule = document.createElement("div");
  capsule.setAttribute("data-settings-capsule", "");
  capsule.innerHTML = '<button type="button">Tema</button><button type="button">Ajustes</button>';
  document.body.append(header, capsule);

  for (const control of document.querySelectorAll<HTMLElement>("[data-site-header] a, [data-site-header] button, [data-settings-capsule] button")) {
    if (control.textContent === "Menu") continue;
    vi.spyOn(control, "getBoundingClientRect").mockReturnValue({ width: 80, height: 40 } as DOMRect);
  }

  return () => {
    header.remove();
    capsule.remove();
  };
}

beforeEach(() => {
  auth.guest = ANA;
  auth.status = "ready";
  panels.layer = null;
  device.tv = false;
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("AccountDataMain sem login", () => {
  it("convida a entrar pelo painel da conta, como Minhas reservas", () => {
    auth.guest = null;
    render(<AccountDataMain />);

    expect(screen.getByRole("heading", { level: 1, name: "Dados da conta" })).toBeTruthy();
    expect(screen.getByText("Entre para ver e alterar os seus dados.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Seus dados" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(panels.openAccountView).toHaveBeenCalledWith("signIn");
  });

  it("enquanto a sessão carrega, avisa na região de status", () => {
    auth.guest = null;
    auth.status = "loading";
    render(<AccountDataMain />);

    expect(screen.getByRole("status").textContent).toBe("Carregando os seus dados…");
    expect(screen.queryByRole("button", { name: "Entrar" })).toBeNull();
  });
});

describe("AccountDataMain logado", () => {
  it("mostra os cartões 01 Nome, 02 E-mail, 03 Senha e, por último, 04 Excluir conta, o avatar e Hóspede desde", () => {
    render(<AccountDataMain />);

    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["01 · Nome", "02 · E-mail", "03 · Senha", "04 · Excluir conta"]);
    expect(toggle("Excluir a conta").closest("li")?.getAttribute("data-tone")).toBe("danger");
    expect(screen.getByTestId("avatar")).toBeTruthy();
    expect(screen.getByText("Hóspede desde março de 2025")).toBeTruthy();
  });

  it("sem uma data de cadastro que se leia, a linha some", () => {
    auth.guest = { ...ANA, createdAt: "" };
    render(<AccountDataMain />);

    expect(screen.queryByText(/Hóspede desde/)).toBeNull();
  });

  it("um cartão aberto por vez", () => {
    render(<AccountDataMain />);

    fireEvent.click(toggle("Alterar o nome"));
    expect(toggle("Fechar").closest("li")?.textContent).toContain("Nome");

    fireEvent.click(toggle("Alterar a senha"));
    expect(toggle("Fechar").closest("li")?.textContent).toContain("Senha");
    expect(toggle("Alterar o nome").getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
  });

  it("Esc fecha sem salvar e o foco volta ao Alterar", () => {
    render(<AccountDataMain />);
    fireEvent.click(toggle("Alterar o nome"));
    press("Escape");

    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
    expect(document.activeElement).toBe(toggle("Alterar o nome"));
    expect(auth.changeName).not.toHaveBeenCalled();
  });

  it("fora da TV, não há dica de teclas nem atalho das setas", () => {
    render(<AccountDataMain />);
    press("ArrowDown");

    expect(screen.queryByText("abrir")).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });
});

describe("AccountDataMain na TV", () => {
  beforeEach(() => {
    device.tv = true;
  });

  it("▲ ▼ andam entre os cartões; sem foco, o primeiro ▼ acende o primeiro", () => {
    render(<AccountDataMain />);

    press("ArrowDown");
    expect(document.activeElement).toBe(toggle("Alterar o nome"));
    press("ArrowDown");
    expect(document.activeElement).toBe(toggle("Alterar o e-mail"));
    press("ArrowDown");
    expect(document.activeElement).toBe(toggle("Alterar a senha"));
    press("ArrowDown");
    expect(document.activeElement).toBe(toggle("Excluir a conta"));
    press("ArrowDown");
    expect(document.activeElement).toBe(toggle("Excluir a conta"));
    press("ArrowUp");
    expect(document.activeElement).toBe(toggle("Alterar a senha"));
  });

  it("no 04 aberto, ▼ vai da senha à pílula de segurar, que fala do OK", () => {
    render(<AccountDataMain />);
    fireEvent.click(toggle("Excluir a conta"));

    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    press("ArrowDown");
    expect(document.activeElement?.textContent).toContain("Segure OK para excluir");
  });

  it("com a recusa do 409, as setas alcançam o Ir para Minhas reservas", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      vi.mocked(deleteAccount).mockResolvedValue({
        ok: false,
        sessionEnded: false,
        blocked: true,
        errors: { form: "Você tem 1 reserva paga por vir." },
      });
      render(<AccountDataMain />);
      fireEvent.click(toggle("Excluir a conta"));
      fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "Antiga#1" } });
      press("ArrowDown");
      fireEvent.keyDown(document.activeElement!, { key: "Enter" });
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS);
      });

      screen.getByLabelText("Senha atual").focus();
      press("ArrowDown");
      expect(document.activeElement).toBe(screen.getByRole("link", { name: "Ir para Minhas reservas" }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("▲ no primeiro cartão sobe para a aba da página no header; ◀ ▶ andam na barra; ▼ volta", () => {
    const removeBar = renderBar();
    try {
      render(<AccountDataMain />);
      press("ArrowDown");
      press("ArrowUp");
      expect(focusedText()).toBe("Dados da conta");

      press("ArrowRight");
      expect(focusedText()).toBe("Conta");
      press("ArrowRight");
      press("ArrowRight");
      expect(focusedText()).toBe("Ajustes");
      press("ArrowRight");
      expect(focusedText()).toBe("Ajustes");

      for (let step = 0; step < 4; step += 1) press("ArrowLeft");
      expect(focusedText()).toBe("Minhas reservas");

      press("ArrowDown");
      expect(document.activeElement).toBe(toggle("Alterar o nome"));
    } finally {
      removeBar();
    }
  });

  it("Voltar no header desce de volta aos cartões, sem sair da página", () => {
    const removeBar = renderBar();
    try {
      render(<AccountDataMain />);
      press("ArrowDown");
      press("ArrowUp");
      press("Escape");

      expect(document.activeElement).toBe(toggle("Alterar o nome"));
      expect(router.push).not.toHaveBeenCalled();
    } finally {
      removeBar();
    }
  });

  it("OK abre o cartão, os outros somem e as setas andam entre os campos dele", () => {
    render(<AccountDataMain />);
    fireEvent.click(toggle("Alterar a senha"));

    expect(screen.getByRole("button", { name: "Alterar o nome", hidden: true }).closest("li")?.hidden).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText("Senha atual"));
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Mostrar/ })).toBeNull();

    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByLabelText("Nova senha"));
    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Salvar a nova senha" }));
    press("ArrowUp");
    expect(document.activeElement).toBe(screen.getByLabelText("Nova senha"));
  });

  it("Voltar fecha o cartão sem salvar e devolve o foco a ele; com tudo fechado, volta ao início", () => {
    render(<AccountDataMain />);
    fireEvent.click(toggle("Alterar o nome"));
    press("Escape");

    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
    expect(document.activeElement).toBe(toggle("Alterar o nome"));
    expect(toggle("Alterar o nome").closest("li")?.hidden).toBe(false);
    expect(auth.changeName).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();

    press("Escape");
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("com um painel lateral aberto, as teclas são dele", () => {
    panels.layer = "account";
    render(<AccountDataMain />);
    press("ArrowDown");
    press("Escape");

    expect(document.activeElement).toBe(document.body);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("a dica de teclas some na primeira tecla e muda com o cartão aberto", () => {
    vi.useFakeTimers();
    try {
      render(<AccountDataMain />);
      const hint = screen.getByText("abrir").closest("p") as HTMLParagraphElement;

      expect(hint.getAttribute("aria-hidden")).toBe("true");
      expect(hint.hasAttribute("data-hidden")).toBe(false);

      press("ArrowDown");
      expect(hint.hasAttribute("data-hidden")).toBe(true);

      act(() => {
        vi.advanceTimersByTime(6000);
      });
      expect(hint.hasAttribute("data-hidden")).toBe(false);

      fireEvent.click(toggle("Alterar o nome"));
      expect(screen.getByText("fechar sem salvar")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
