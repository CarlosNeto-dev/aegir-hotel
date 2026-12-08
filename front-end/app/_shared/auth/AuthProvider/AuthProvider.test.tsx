// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifySessionExpired } from "@/app/_shared/lib/api/core/session-refresh";
import type { NameChangeFailure, SignInFailure } from "./AuthProvider";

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

import AuthProvider from "./AuthProvider";
import { useAuth } from "./useAuth";

const USER = {
  id: "0b6f6f0e-0000-4000-8000-000000000001",
  nome: "Ana Lima",
  email: "ana@exemplo.com",
  criado_em: "2025-03-10T12:00:00Z",
  atualizado_em: "2025-03-10T12:00:00Z",
};

/* Quem lê a sessão: mostra o nome e guarda as ações para o teste chamar. */
const handle: {
  signIn: ((email: string, password: string) => Promise<SignInFailure | null>) | null;
  signOut: (() => Promise<void>) | null;
  changeName: ((name: string) => Promise<NameChangeFailure | null>) | null;
  syncSession: (() => Promise<void>) | null;
  forgetSession: (() => void) | null;
} = {
  signIn: null,
  signOut: null,
  changeName: null,
  syncSession: null,
  forgetSession: null,
};

function Reader() {
  const { guest, status, sessionEndings, signIn, signOut, changeName, syncSession, forgetSession } = useAuth();
  handle.signIn = signIn;
  handle.signOut = signOut;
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

function renderProvider() {
  render(
    <AuthProvider>
      <Reader />
    </AuthProvider>,
  );
}

async function renderSignedIn() {
  renderProvider();
  await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("Ana Lima|2025-03-10T12:00:00Z"));
}

/* Quem nunca entrou neste navegador: sem a marca, visitante na hora. */
async function renderVisitor() {
  localStorage.clear();
  renderProvider();
  await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("visitante"));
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

  it("sem a marca da sessão, fica pronto como visitante sem perguntar ao /me", async () => {
    await renderVisitor();

    expect(api.fetchSessionUser).not.toHaveBeenCalled();
  });

  it("o /me diz 401 ao abrir: visitante", async () => {
    api.fetchSessionUser.mockResolvedValue(null);
    renderProvider();

    await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("visitante"));
  });

  it("a API fora do ar ao abrir: visitante por agora, sem travar, e a marca fica para a próxima visita", async () => {
    api.fetchSessionUser.mockRejectedValue(new TypeError("Failed to fetch"));
    renderProvider();

    await waitFor(() => expect(screen.getByTestId("guest").textContent).toBe("visitante"));
    expect(localStorage.getItem("session")).toBe("1");
    expect(screen.getByTestId("endings").textContent).toBe("0");
  });

  it("signIn com e-mail ou senha errados devolve a frase e marca as credenciais", async () => {
    await renderVisitor();
    api.login.mockResolvedValue({ ok: false, message: "E-mail ou senha incorretos.", credentials: true });

    let failure: SignInFailure | null = null;
    await act(async () => {
      failure = await handle.signIn!("ana@exemplo.com", "errada");
    });

    expect(failure).toEqual({ message: "E-mail ou senha incorretos.", credentials: true });
    expect(api.fetchSessionUser).not.toHaveBeenCalled();
    expect(screen.getByTestId("guest").textContent).toBe("visitante");
    expect(localStorage.getItem("session")).toBeNull();
  });

  it("signIn certo entra e marca a sessão neste aparelho", async () => {
    await renderVisitor();
    api.login.mockResolvedValue({ ok: true });

    let failure: SignInFailure | null = { message: "", credentials: false };
    await act(async () => {
      failure = await handle.signIn!("ana@exemplo.com", "Certa#123");
    });

    expect(failure).toBeNull();
    expect(screen.getByTestId("guest").textContent).toBe("Ana Lima|2025-03-10T12:00:00Z");
    expect(localStorage.getItem("session")).toBe("1");
  });

  it.each([
    ["o /me diz que não há sessão", () => api.fetchSessionUser.mockResolvedValue(null)],
    ["o /me não responde", () => api.fetchSessionUser.mockRejectedValue(new TypeError("Failed to fetch"))],
  ])("signIn aceito, mas %s: avisa que a sessão não abriu e continua visitante", async (_case, arrange) => {
    await renderVisitor();
    api.login.mockResolvedValue({ ok: true });
    arrange();

    let failure: SignInFailure | null = null;
    await act(async () => {
      failure = await handle.signIn!("ana@exemplo.com", "Certa#123");
    });

    expect(failure).toEqual({ message: "Não foi possível abrir a sua sessão. Tente de novo.", credentials: false });
    expect(screen.getByTestId("guest").textContent).toBe("visitante");
    expect(localStorage.getItem("session")).toBeNull();
  });

  it("a sessão de quem está logado termina sozinha: visitante, a marca sai e o painel é avisado", async () => {
    await renderSignedIn();

    act(() => {
      notifySessionExpired();
    });

    expect(screen.getByTestId("guest").textContent).toBe("visitante");
    expect(localStorage.getItem("session")).toBeNull();
    expect(screen.getByTestId("endings").textContent).toBe("1");
  });

  it("o aviso de sessão vencida sem ninguém logado só apaga a marca, sem contar um fim", async () => {
    await renderVisitor();
    localStorage.setItem("session", "1");

    act(() => {
      notifySessionExpired();
    });

    expect(localStorage.getItem("session")).toBeNull();
    expect(screen.getByTestId("endings").textContent).toBe("0");
  });

  it("signOut com o logout falhando: a pessoa sai mesmo assim", async () => {
    await renderSignedIn();
    api.logout.mockRejectedValue(new TypeError("Failed to fetch"));

    await act(async () => {
      await expect(handle.signOut!()).resolves.toBeUndefined();
    });

    expect(screen.getByTestId("guest").textContent).toBe("visitante");
    expect(localStorage.getItem("session")).toBeNull();
    expect(screen.getByTestId("endings").textContent).toBe("0");
  });

  it("syncSession com a API fora do ar mantém quem está logado", async () => {
    await renderSignedIn();
    api.refreshSession.mockResolvedValue(undefined);
    api.fetchSessionUser.mockRejectedValue(new TypeError("Failed to fetch"));

    await act(async () => {
      await handle.syncSession!();
    });

    expect(screen.getByTestId("guest").textContent).toBe("Ana Lima|2025-03-10T12:00:00Z");
    expect(localStorage.getItem("session")).toBe("1");
  });
});
