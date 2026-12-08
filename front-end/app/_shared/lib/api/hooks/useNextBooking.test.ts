// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";

const { auth, fetchNextBooking, onReturn } = vi.hoisted(() => ({
  auth: { guest: null as { email: string } | null },
  fetchNextBooking: vi.fn(),
  onReturn: { refresh: null as (() => void) | null },
}));

vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => auth,
}));

vi.mock("@/app/_shared/lib/api/endpoints/bookings", () => ({ fetchNextBooking }));

// A volta à aba, sem relógio: o teste chama a função que o hook entregou.
vi.mock("./useRefreshOnReturn", () => ({
  useRefreshOnReturn: (refresh: () => void, enabled: boolean) => {
    onReturn.refresh = enabled ? refresh : null;
  },
}));

import { useNextBooking } from "./useNextBooking";

/* Uma reserva só com o que importa aqui: o id. */
function booking(id: string): Booking {
  return {
    id,
    status: "CONFIRMADA",
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 100,
    total: 400,
    accommodation: { code: "suite", name: "Suíte", photoUrl: "/photos/x.webp" },
  };
}

/* Uma promessa que o teste resolve quando quiser. */
function deferred<Value>() {
  let resolve!: (value: Value) => void;
  const promise = new Promise<Value>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  auth.guest = null;
});

afterEach(() => {
  cleanup();
  fetchNextBooking.mockReset();
  vi.restoreAllMocks();
});

describe("useNextBooking", () => {
  it("sem ninguém logado não pergunta à API", () => {
    const { result } = renderHook(() => useNextBooking(true));

    expect(fetchNextBooking).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it("logado, devolve a próxima estadia quando a API responde", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchNextBooking.mockResolvedValue(booking("a"));

    const { result } = renderHook(() => useNextBooking(true));

    await waitFor(() => expect(result.current?.id).toBe("a"));
  });

  it("204 e erro deixam null, sem erro solto", async () => {
    const consoleError = vi.spyOn(console, "error");
    auth.guest = { email: "ana@exemplo.com" };

    fetchNextBooking.mockResolvedValue(null);
    const empty = renderHook(() => useNextBooking(true));
    await waitFor(() => expect(fetchNextBooking).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(empty.result.current).toBeNull();

    fetchNextBooking.mockRejectedValue(new Error("rede"));
    const failed = renderHook(() => useNextBooking(true));
    await waitFor(() => expect(fetchNextBooking).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(failed.result.current).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("trocar de conta descarta a resposta atrasada da anterior", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const late = deferred<Booking | null>();
    fetchNextBooking.mockReturnValueOnce(late.promise);
    fetchNextBooking.mockResolvedValueOnce(booking("bia"));

    const { result, rerender } = renderHook(() => useNextBooking(true));
    auth.guest = { email: "bia@exemplo.com" };
    rerender();
    await waitFor(() => expect(result.current?.id).toBe("bia"));

    await act(async () => late.resolve(booking("ana")));
    expect(result.current?.id).toBe("bia");
  });

  it("com o painel fechado não pergunta à API", () => {
    auth.guest = { email: "ana@exemplo.com" };

    renderHook(() => useNextBooking(false));

    expect(fetchNextBooking).not.toHaveBeenCalled();
  });

  it("cada abertura pergunta de novo e mostra a anterior enquanto espera", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const second = deferred<Booking | null>();
    fetchNextBooking.mockResolvedValueOnce(booking("a"));
    fetchNextBooking.mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook(({ open }) => useNextBooking(open), { initialProps: { open: true } });
    await waitFor(() => expect(result.current?.id).toBe("a"));

    rerender({ open: false });
    rerender({ open: true });
    expect(fetchNextBooking).toHaveBeenCalledTimes(2);
    expect(result.current?.id).toBe("a");

    await act(async () => second.resolve(booking("b")));
    expect(result.current?.id).toBe("b");
  });

  it("a volta à aba pergunta de novo, mostrando a anterior enquanto espera", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const fresh = deferred<Booking | null>();
    fetchNextBooking.mockResolvedValueOnce(booking("a"));
    fetchNextBooking.mockReturnValueOnce(fresh.promise);

    const { result } = renderHook(() => useNextBooking(true));
    await waitFor(() => expect(result.current?.id).toBe("a"));

    act(() => onReturn.refresh?.());
    expect(fetchNextBooking).toHaveBeenCalledTimes(2);
    expect(result.current?.id).toBe("a");

    await act(async () => fresh.resolve(null));
    expect(result.current).toBeNull();
  });

  it("com o painel fechado, a volta à aba não está ligada", () => {
    auth.guest = { email: "ana@exemplo.com" };

    renderHook(() => useNextBooking(false));

    expect(onReturn.refresh).toBeNull();
  });

  it("busca de novo quando a versão muda", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchNextBooking.mockResolvedValueOnce(booking("a"));
    fetchNextBooking.mockResolvedValueOnce(booking("b"));

    const { result, rerender } = renderHook(({ version }) => useNextBooking(true, version), {
      initialProps: { version: 0 },
    });
    await waitFor(() => expect(result.current?.id).toBe("a"));

    rerender({ version: 1 });

    await waitFor(() => expect(result.current?.id).toBe("b"));
    expect(fetchNextBooking).toHaveBeenCalledTimes(2);
  });
});
