// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readProfile } from "@/app/_shared/auth/guest-profile";

const GUEST = { name: "Ana Souza", email: "ana@email.com", profile: "hospede" };

const { close, push } = vi.hoisted(() => ({ close: vi.fn(), push: vi.fn() }));

vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ guest: GUEST }),
}));

vi.mock("../../../PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ close }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

/* O next/image precisa do servidor do Next; aqui basta um <img> comum. */
vi.mock("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) =>
    createElement("img", { src, alt, className }),
}));

import SignedIn from "./SignedIn";

const onNavigate = vi.fn();

function openAvatarPicker() {
  fireEvent.click(screen.getByRole("button", { name: "Trocar foto de perfil" }));
}

beforeEach(() => {
  localStorage.clear();
  onNavigate.mockReset();
  close.mockReset();
  push.mockReset();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  render(createElement(SignedIn, { onNavigate }));
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("SignedIn", () => {
  it("mostra o nome e os quatro cards, sem resumo inventado", () => {
    expect(screen.getByText("Ana Souza")).toBeTruthy();
    for (const label of ["Minhas reservas", "Pagamentos feitos", "Dados da conta", "Sair"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.queryByText(/próxima|passada|pagos?/)).toBeNull();
  });

  it("Sair volta para Entrar", () => {
    fireEvent.click(screen.getByText("Sair"));
    expect(onNavigate).toHaveBeenCalledWith("signIn");
  });

  it("Minhas reservas fecha o painel e abre a página das reservas", () => {
    expect(screen.getByText("Datas, tipo de acomodação e status de cada reserva.")).toBeTruthy();

    fireEvent.click(screen.getByText("Minhas reservas"));

    expect(close).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/minhas-reservas");
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("a foto de perfil abre a escolha no lugar dos cards", () => {
    openAvatarPicker();

    expect(screen.getByRole("heading", { name: "Trocar foto de perfil" })).toBeTruthy();
    expect(screen.queryByText("Minhas reservas")).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(1 + 12 + 8);
  });

  it("escolher um ícone grava na hora e marca o rádio", () => {
    openAvatarPicker();

    const moon = screen.getByRole("radio", { name: "Lua" });
    fireEvent.click(moon);

    expect(readProfile(GUEST.email).avatar).toEqual({ kind: "icon", id: "moon" });
    expect((screen.getByRole("radio", { name: "Lua" }) as HTMLInputElement).checked).toBe(true);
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

  it("Enter salva a frase limpa e devolve o foco ao botão", () => {
    const input = editPhrase();
    fireEvent.change(input, { target: { value: "  Sempre   no mar " } });
    act(() => {
      fireEvent.submit(input.form as HTMLFormElement);
    });

    expect(readProfile(GUEST.email).phrase).toBe("Sempre no mar");
    const button = screen.getByRole("button", { name: "Editar a frase do perfil: Sempre no mar" });
    expect(document.activeElement).toBe(button);
  });

  it("Esc desiste sem salvar e sem fechar o painel", () => {
    const panelEsc = vi.fn();
    document.addEventListener("keydown", panelEsc);
    const input = editPhrase();

    fireEvent.change(input, { target: { value: "Rascunho" } });
    fireEvent.keyDown(input, { key: "Escape" });

    expect(readProfile(GUEST.email).phrase).toBe("");
    expect(screen.getByRole("button", { name: "Escrever uma frase no perfil" })).toBeTruthy();
    expect(panelEsc).not.toHaveBeenCalled();
    document.removeEventListener("keydown", panelEsc);
  });
});
