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
    refreshSession: vi.fn(),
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

/* Quem lê a sessão: mostra o nome e guarda o changeName e o syncSession para o teste chamar. */
const handle: {
  changeName: ((name: string) => Promise<NameChangeFailure | null>) | null;
  syncSession: (() => Promise<void>) | null;
  forgetSession: (() => void) | null;
} = {
  changeName: null,
  syncSession: null,
  forgetSession: null,
};

function Reader() {
  const { guest, status, sessionEndings, changeName, syncSession, forgetSession } = useAuth();
  handle.changeName = changeName;
  handle.syncSession = syncSession;
  handle.forgetSession = forgetSession;
  return (
    <>
      <p data-testid="guest">{status === "ready" ? (guest ? `${guest.name}|${guest.createdAt}` : "visitante") : "…"}</p>
      <p data-testid="endings">{sessionEndings}</p>
    </>
  );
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

  it("syncSession renova os cookies e relê o /me, para o e-mail novo valer no site", async () => {
    await renderSignedIn();
    api.refreshSession.mockResolvedValue(undefined);
    api.fetchSessionUser.mockResolvedValue({ ...USER, nome: "Ana Nova" });

    await act(async () => {
      await handle.syncSession!();
    });

    expect(api.refreshSession).toHaveBeenCalledTimes(1);
    expect(api.refreshSession.mock.invocationCallOrder[0]).toBeLessThan(api.fetchSessionUser.mock.invocationCallOrder[1]);
    expect(screen.getByTestId("guest").textContent).toBe("Ana Nova|2025-03-10T12:00:00Z");
  });

  it("syncSession sem sessão neste aparelho não pergunta nada à API", async () => {
    localStorage.clear();
    render(
      <AuthProvider>
        <Reader />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("visitante"));

    await act(async () => {
      await handle.syncSession!();
    });

    expect(api.refreshSession).not.toHaveBeenCalled();
    expect(api.fetchSessionUser).not.toHaveBeenCalled();
  });

  it("forgetSession (a conta excluída) vira visitante na hora, sem logout nem aviso de sessão terminada", async () => {
    await renderSignedIn();

    act(() => {
      handle.forgetSession!();
    });

    expect(screen.getByTestId("guest").textContent).toBe("visitante");
    expect(localStorage.getItem("session")).toBeNull();
    expect(api.logout).not.toHaveBeenCalled();
    expect(screen.getByTestId("endings").textContent).toBe("0");
  });
});
