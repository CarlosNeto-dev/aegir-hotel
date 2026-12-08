// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Sem cortina montada (como no jsdom): a troca de página segue direto pelo router. */
vi.mock("@/app/_shared/lib/section-nav", () => ({ curtainTo: () => false, followWithCurtain: () => undefined }));

const GUEST = { name: "Ana Souza", email: "ana@email.com" };

const api = vi.hoisted(() => ({
  fetchAppearance: vi.fn(),
  changeAppearance: vi.fn(),
  sendImage: vi.fn(),
  fetchImage: vi.fn(),
}));

vi.mock("@/app/_shared/lib/api/endpoints/appearance", () => api);

const { close, push } = vi.hoisted(() => ({ close: vi.fn(), push: vi.fn() }));

vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ guest: GUEST }),
}));

vi.mock("../../../PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ close, layer: "account" }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

/* O next/image precisa do servidor do Next; aqui basta um <img> comum. */
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) =>
    createElement("img", { src, alt, className }),
}));

/* A próxima estadia que o hook devolve; null (o padrão) é "sem viagem marcada". */
const nextStay = vi.hoisted(() => ({ booking: null as unknown, active: null as unknown }));

vi.mock("@/app/_shared/lib/api/hooks/useNextBooking", () => ({
  useNextBooking: (active: boolean) => {
    nextStay.active = active;
    return nextStay.booking;
  },
}));

/* As reservas recentes que o hook devolve; null (o padrão) é "ainda não chegou". */
const recent = vi.hoisted(() => ({ value: null as unknown, active: null as unknown }));

vi.mock("@/app/_shared/lib/api/hooks/useRecentBookings", () => ({
  useRecentBookings: (active: boolean) => {
    recent.active = active;
    return recent.value;
  },
}));

/* O relógio tem os próprios testes; aqui basta saber onde ele está. */
vi.mock("../../MilosClock/MilosClock", () => ({
  default: () => createElement("div", { "data-testid": "milos-clock" }),
}));

const NEXT_BOOKING = {
  id: "r1",
  status: "CONFIRMADA",
  checkIn: "2027-01-20",
  checkOut: "2027-01-24",
  guests: 2,
  nightlyRate: 8700,
  total: 34800,
  accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/suite-cliff.webp" },
};

const onNavigate = vi.fn();

function openAvatarPicker() {
  fireEvent.click(screen.getByRole("button", { name: "Trocar foto de perfil" }));
}

// A loja do perfil guarda estado no módulo: cada teste importa um SignedIn novo.
beforeEach(async () => {
  vi.resetModules();
  nextStay.booking = null;
  recent.value = null;
  onNavigate.mockReset();
  close.mockReset();
  push.mockReset();
  api.fetchAppearance.mockResolvedValue({ ok: true, appearance: { avatar: null, cover: null, phrase: "" } });
  api.changeAppearance.mockResolvedValue({ ok: true });
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  const { default: SignedIn } = await import("./SignedIn");
  await act(async () => {
    render(createElement(SignedIn, { onNavigate }));
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/* Uma reserva da lista, só com o que o bloco mostra. */
function stay(code: string, name: string) {
  return { ...NEXT_BOOKING, id: `${code}-${name}`, checkIn: "2026-12-18", checkOut: "2026-12-24", accommodation: { code, name, photoUrl: `/photos/${code}.webp` } };
}

// O SignedIn do beforeEach nasceu sem reservas; aqui ele renasce com outras.
async function renderWithRecent(value: unknown) {
  cleanup();
  recent.value = value;
  const { default: SignedIn } = await import("./SignedIn");
  await act(async () => {
    render(createElement(SignedIn, { onNavigate }));
  });
}

describe("SignedIn", () => {
  it("mostra o nome e os blocos, sem resumo inventado", () => {
    expect(screen.getAllByText("Ana Souza").length).toBeGreaterThan(0);
    for (const label of ["Minhas reservas", "Dados da conta", "Sair"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    // O PIX mora em cada reserva pendente (#170): não há bloco de Pagamentos.
    expect(screen.queryByText("Pagamentos")).toBeNull();
    expect(screen.queryByText(/próxima|passada|pagos?/)).toBeNull();
    expect(screen.getByTestId("milos-clock")).toBeTruthy();
  });

  it("pede as reservas recentes só com o painel da conta aberto", () => {
    expect(recent.active).toBe(true);
  });

  it("Dados da conta resume o que a página tem hoje, sem expor o e-mail", () => {
    expect(screen.getByText("Nome, e-mail, senha")).toBeTruthy();
    expect(screen.getAllByText("Ana Souza")).toHaveLength(1);
    expect(screen.queryByText(/ana@email\.com/)).toBeNull();
  });

  it("Sair volta para Entrar", () => {
    fireEvent.click(screen.getByText("Sair"));
    expect(onNavigate).toHaveBeenCalledWith("signIn");
  });

  it("enquanto as reservas não chegam, o bloco fica só com o rótulo", () => {
    const block = screen.getByRole("button", { name: "Minhas reservas" });

    expect(block.textContent).not.toMatch(/\d/);
    expect(screen.queryByText(/primeira estadia/)).toBeNull();
  });

  it("Minhas reservas fecha o painel e abre a página das reservas", () => {
    fireEvent.click(screen.getByRole("button", { name: "Minhas reservas" }));

    expect(close).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/minhas-reservas");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("Dados da conta fecha o painel e abre a página dos dados", () => {
    fireEvent.click(screen.getByRole("button", { name: /^Dados da conta/ }));

    expect(close).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/dados-da-conta");
  });

  it("com reservas mostra o número, a última e a pilha de fotos", async () => {
    const list = [stay("suite-falesia", "Suíte Falésia"), stay("suite-mar", "Suíte Mar"), stay("suite-mar", "Suíte Mar"), stay("villa", "Villa"), stay("torre", "Torre")];
    await renderWithRecent({ bookings: list, more: false });

    const block = screen.getByRole("button", { name: /^Minhas reservas: 5 reservas/ });
    expect(screen.getByText("A última: Suíte Falésia")).toBeTruthy();
    expect(block.querySelectorAll("img")).toHaveLength(3);

    fireEvent.click(block);
    expect(push).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("se a última já está na faixa da próxima estadia, o bloco não repete: dá os nomes das suítes", async () => {
    nextStay.booking = NEXT_BOOKING;
    const list = [{ ...stay("suite-falesia", "Suíte Falésia"), id: NEXT_BOOKING.id }, stay("villa", "Villa Enseada")];
    await renderWithRecent({ bookings: list, more: false });

    expect(screen.queryByText(/A última/)).toBeNull();
    expect(screen.getByText("Suíte Falésia e Villa Enseada")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Minhas reservas: 2 reservas, em Suíte Falésia e Villa Enseada$/ })).toBeTruthy();
  });

  it("sem reservas convida para a primeira e leva às acomodações", async () => {
    await renderWithRecent({ bookings: [], more: false });

    const block = screen.getByRole("button", { name: /Sua primeira estadia começa aqui/ });
    fireEvent.click(block);

    expect(close).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/acomodacoes");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a foto de perfil abre a escolha no lugar dos blocos, do relógio e do Sair", () => {
    openAvatarPicker();

    expect(screen.getByRole("heading", { name: "Trocar foto de perfil" })).toBeTruthy();
    expect(screen.queryByText("Minhas reservas")).toBeNull();
    expect(screen.queryByTestId("milos-clock")).toBeNull();
    expect(screen.queryByText("Sair")).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(1 + 12 + 8);
  });

  it("escolher um ícone salva na conta e marca o rádio", async () => {
    openAvatarPicker();

    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: "Lua" }));
    });

    expect(api.changeAppearance).toHaveBeenCalledWith({ avatar: "moon" });
    expect((screen.getByRole("radio", { name: "Lua" }) as HTMLInputElement).checked).toBe(true);
  });

  it("a API recusou: a escolha volta e o aviso diz para tentar de novo", async () => {
    api.changeAppearance.mockResolvedValue({ ok: false });
    openAvatarPicker();

    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: "Lua" }));
    });

    expect((screen.getByRole("radio", { name: "Iniciais" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("Não deu para salvar agora. Tente de novo.");
  });

  it("Esc fecha a escolha sem passar o Esc adiante (o painel fica aberto)", () => {
    const panelEsc = vi.fn();
    document.addEventListener("keydown", panelEsc);
    openAvatarPicker();

    fireEvent.keyDown(screen.getByRole("radio", { name: "Lua" }), { key: "Escape" });

    expect(screen.queryByRole("heading", { name: "Trocar foto de perfil" })).toBeNull();
    expect(screen.getByText("Minhas reservas")).toBeTruthy();
    expect(panelEsc).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Trocar foto de perfil" }));
    document.removeEventListener("keydown", panelEsc);
  });

  it("a capa abre as fotos do Aegir, e a automática vem marcada", () => {
    fireEvent.click(screen.getByRole("button", { name: "Trocar capa" }));

    expect(screen.getAllByRole("radio")).toHaveLength(1 + 7);
    expect((screen.getByRole("radio", { name: /Automática/ }) as HTMLInputElement).checked).toBe(true);
  });
});

describe("a frase do perfil", () => {
  function editPhrase(): HTMLInputElement {
    fireEvent.click(screen.getByRole("button", { name: "Escrever uma frase no perfil" }));
    return screen.getByLabelText("Frase do perfil") as HTMLInputElement;
  }

  it("Enter salva a frase limpa e devolve o foco ao botão", async () => {
    const input = editPhrase();
    fireEvent.change(input, { target: { value: "  Sempre   no mar " } });
    await act(async () => {
      fireEvent.submit(input.form as HTMLFormElement);
    });

    expect(api.changeAppearance).toHaveBeenCalledWith({ phrase: "Sempre no mar" });
    const button = screen.getByRole("button", { name: "Editar a frase do perfil: Sempre no mar" });
    expect(document.activeElement).toBe(button);
  });

  it("Esc desiste sem salvar e sem fechar o painel", () => {
    const panelEsc = vi.fn();
    document.addEventListener("keydown", panelEsc);
    const input = editPhrase();

    fireEvent.change(input, { target: { value: "Rascunho" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(api.changeAppearance).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Escrever uma frase no perfil" })).toBeTruthy();
    expect(panelEsc).not.toHaveBeenCalled();
    document.removeEventListener("keydown", panelEsc);
  });

  it("a API recusou: a frase antiga volta e um aviso aparece", async () => {
    api.changeAppearance.mockResolvedValue({ ok: false });
    const input = editPhrase();
    fireEvent.change(input, { target: { value: "Mar" } });

    await act(async () => {
      fireEvent.submit(input.form as HTMLFormElement);
    });

    expect(screen.getByRole("button", { name: "Escrever uma frase no perfil" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Não deu para salvar a frase. Tente de novo.");
  });
});

describe("SignedIn: o lembrete da próxima estadia", () => {
  const reminder = /^Sua próxima estadia: Suíte Falésia/;

  // O SignedIn do beforeEach nasceu sem estadia; aqui ele renasce com uma.
  async function renderWithNextStay() {
    cleanup();
    nextStay.booking = NEXT_BOOKING;
    const { default: SignedIn } = await import("./SignedIn");
    let view!: ReturnType<typeof render>;
    await act(async () => {
      view = render(createElement(SignedIn, { onNavigate }));
    });
    return () => view.rerender(createElement(SignedIn, { onNavigate }));
  }

  it("pede a próxima estadia só com o painel da conta aberto", () => {
    expect(nextStay.active).toBe(true);
  });

  it("a estadia cancelada fecha a faixa antes de sair, sem pulo", async () => {
    const rerender = await renderWithNextStay();
    const root = screen.getByRole("button", { name: reminder }).closest("[data-open]")!;
    expect(root).toBeTruthy();

    nextStay.booking = null;
    act(() => rerender());

    expect(root.isConnected).toBe(true);
    expect(root.hasAttribute("data-open")).toBe(false);

    act(() => {
      fireEvent.transitionEnd(root);
    });
    expect(screen.queryByRole("button", { name: reminder })).toBeNull();
  });

  it("sem próxima estadia o painel fica igual: só os blocos", () => {
    expect(screen.queryByRole("button", { name: reminder })).toBeNull();
  });

  it("com próxima estadia mostra a faixa, e o clique fecha o painel e abre minhas reservas", async () => {
    await renderWithNextStay();

    const strip = screen.getByRole("button", { name: reminder });
    expect(strip.textContent).toContain("Suíte Falésia");
    expect(strip.textContent).toContain("20 → 24 jan · 2 hóspedes");

    fireEvent.click(strip);

    expect(close).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("a escolha de perfil tira a faixa junto com os blocos", async () => {
    await renderWithNextStay();

    openAvatarPicker();

    expect(screen.queryByRole("button", { name: reminder })).toBeNull();
  });
});
