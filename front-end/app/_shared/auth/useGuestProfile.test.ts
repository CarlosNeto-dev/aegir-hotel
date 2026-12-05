// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PROFILE, type GuestProfile } from "./guest-profile";

const api = vi.hoisted(() => ({
  fetchAppearance: vi.fn(),
  changeAppearance: vi.fn(),
  sendImage: vi.fn(),
  fetchImage: vi.fn(),
}));

vi.mock("@/app/_shared/lib/api/endpoints/appearance", () => api);

type Hook = typeof import("./useGuestProfile");

const EMAIL = "ana@email.com";

let useGuestProfile: Hook["useGuestProfile"];

beforeEach(async () => {
  vi.resetModules();
  api.fetchAppearance.mockResolvedValue({
    ok: true,
    appearance: { avatar: null, cover: null, phrase: "Salva" },
  });
  api.changeAppearance.mockResolvedValue({ ok: true });
  ({ useGuestProfile } = await import("./useGuestProfile"));
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("useGuestProfile", () => {
  it("começa no padrão e troca pelo perfil da conta quando a API responde", async () => {
    const { result } = renderHook(() => useGuestProfile(EMAIL));

    expect(result.current[0]).toEqual(DEFAULT_PROFILE);
    await waitFor(() => expect(result.current[0].phrase).toBe("Salva"));
  });

  it("update salva e devolve null quando deu certo", async () => {
    const { result } = renderHook(() => useGuestProfile(EMAIL));
    await waitFor(() => expect(result.current[0].phrase).toBe("Salva"));

    let failure: unknown;
    await act(async () => {
      failure = await result.current[1]({ avatar: { kind: "icon", id: "moon" } });
    });

    expect(failure).toBeNull();
    expect(result.current[0].avatar).toEqual({ kind: "icon", id: "moon" });
  });

  it("dois leitores da mesma conta veem a mesma mudança (header e painel)", async () => {
    const header = renderHook(() => useGuestProfile(EMAIL));
    const panel = renderHook(() => useGuestProfile(EMAIL));
    await waitFor(() => expect(header.result.current[0].phrase).toBe("Salva"));

    await act(async () => {
      await panel.result.current[1]({ avatar: { kind: "icon", id: "orion" } });
    });

    expect(header.result.current[0].avatar).toEqual({ kind: "icon", id: "orion" });
    expect(api.fetchAppearance).toHaveBeenCalledTimes(1);
  });

  it("na hidratação começa no padrão (como no servidor), sem erro do React", async () => {
    const consoleError = vi.spyOn(console, "error");
    const seen: GuestProfile[] = [];

    const { result } = renderHook(
      () => {
        const [profile] = useGuestProfile(EMAIL);
        seen.push(profile);
        return profile;
      },
      { hydrate: true },
    );

    expect(seen[0]).toEqual(DEFAULT_PROFILE);
    await waitFor(() => expect(result.current.phrase).toBe("Salva"));
    expect(consoleError).not.toHaveBeenCalled();
  });
});
