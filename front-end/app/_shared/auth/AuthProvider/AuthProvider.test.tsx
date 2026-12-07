// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NameChangeFailure } from "./AuthProvider";

const { api } = vi.hoisted(() => ({
  api: {
    fetchSessionUser: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    changeName: vi.fn(),
  },
}));

vi.mock("@/app/_shared/lib/api/endpoints/auth", () => api);

import AuthProvider, { useAuth } from "./AuthProvider";

const USER = {
  id: "0b6f6f0e-0000-4000-8000-000000000001",
  nome: "Ana Lima",
  email: "ana@exemplo.com",
  criado_em: "2025-03-10T12:00:00Z",
  atualizado_em: "2025-03-10T12:00:00Z",
};

/* Quem lê a sessão: mostra o nome e guarda o changeName para o teste chamar. */
const handle: { changeName: ((name: string) => Promise<NameChangeFailure | null>) | null } = {
  changeName: null,
};

function Reader() {
  const { guest, status, changeName } = useAuth();
  handle.changeName = changeName;
  return <p data-testid="guest">{status === "ready" ? (guest ? `${guest.name}|${guest.createdAt}` : "visitante") : "…"}</p>;
}

async function renderSignedIn() {
  render(
    <AuthProvider>
      <Reader />
    </AuthProvider>,
  );
  await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("Ana Lima|2025-03-10T12:00:00Z"));
}

beforeEach(() => {
  localStorage.setItem("session", "1");
  api.fetchSessionUser.mockResolvedValue(USER);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.clearAllMocks();
});

describe("AuthProvider", () => {
  it("lê a sessão do /me, com a data do cadastro", async () => {
    await renderSignedIn();

    expect(api.fetchSessionUser).toHaveBeenCalledTimes(1);
  });

  it("changeName troca o nome na hora com o usuário do PATCH, sem perguntar ao /me de novo", async () => {
    await renderSignedIn();
    api.changeName.mockResolvedValue({ ok: true, user: { ...USER, nome: "Ana Souza" } });

    let failure: NameChangeFailure | null = { sessionEnded: false, errors: {} };
    await act(async () => {
      failure = await handle.changeName!("Ana Souza");
    });

    expect(failure).toBeNull();
    expect(api.changeName).toHaveBeenCalledWith("Ana Souza");
    expect(screen.getByTestId("guest").textContent).toBe("Ana Souza|2025-03-10T12:00:00Z");
    expect(api.fetchSessionUser).toHaveBeenCalledTimes(1);
  });

  it("changeName recusado devolve os erros e mantém o nome", async () => {
    await renderSignedIn();
    api.changeName.mockResolvedValue({ ok: false, sessionEnded: false, errors: { name: "Nome curto." } });

    let failure: NameChangeFailure | null = null;
    await act(async () => {
      failure = await handle.changeName!("An");
    });

    expect(failure).toEqual({ sessionEnded: false, errors: { name: "Nome curto." } });
    expect(screen.getByTestId("guest").textContent).toBe("Ana Lima|2025-03-10T12:00:00Z");
  });
});
