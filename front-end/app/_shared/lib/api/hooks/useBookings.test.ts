// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  Booking,
  BookingsPage,
  CancelBookingResult,
} from "@/app/_shared/lib/api/endpoints/bookings";

const { auth, fetchBookings, cancelBooking, onReturn } = vi.hoisted(() => ({
  auth: { guest: null as { email: string } | null },
  fetchBookings: vi.fn(),
  cancelBooking: vi.fn(),
  onReturn: { refresh: null as (() => void) | null },
}));

vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => auth,
}));

vi.mock("@/app/_shared/lib/api/endpoints/bookings", () => ({ fetchBookings, cancelBooking, BOOKINGS_MAX_PAGE_SIZE: 50 }));

// A volta à aba, sem relógio: o teste chama a função que o hook entregou.
vi.mock("./useRefreshOnReturn", () => ({
  useRefreshOnReturn: (refresh: () => void, enabled: boolean) => {
    onReturn.refresh = enabled ? refresh : null;
  },
}));

import { useBookings } from "./useBookings";

/* Uma reserva só com o que importa aqui: o id. */
function booking(id: string, status: Booking["status"] = "PENDENTE"): Booking {
  return {
    id,
    status,
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 100,
    total: 400,
    accommodation: { code: "suite", name: "Suíte", photoUrl: "/photos/x.webp" },
  };
}

function page(ids: string[], nextCursor: string | null): BookingsPage {
  return { bookings: ids.map((id) => booking(id)), nextCursor };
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
  fetchBookings.mockReset();
  cancelBooking.mockReset();
});

describe("useBookings", () => {
  it("sem ninguém logado, não pergunta à API", () => {
    const { result } = renderHook(() => useBookings());

    expect(fetchBookings).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it("logado, carrega a primeira página", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValue(page(["a", "b"], null));

    const { result } = renderHook(() => useBookings());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b"]);
    expect(result.current.hasMore).toBe(false);
    expect(fetchBookings).toHaveBeenCalledWith();
  });

  it("sem ninguém logado, a volta à aba não está ligada", () => {
    renderHook(() => useBookings());

    expect(onReturn.refresh).toBeNull();
  });

  it("a volta à aba recarrega em silêncio a primeira página", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a", "b"], null));
    const fresh = deferred<BookingsPage>();
    fetchBookings.mockReturnValueOnce(fresh.promise);

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).not.toBeNull());

    act(() => onReturn.refresh?.());
    expect(result.current.loading).toBe(false);
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b"]);

    await act(async () => fresh.resolve({ bookings: [booking("a", "CANCELADA"), booking("b")], nextCursor: null }));

    expect(fetchBookings).toHaveBeenLastCalledWith();
    expect(result.current.data?.[0].status).toBe("CANCELADA");
  });

  it("com páginas a mais carregadas, a volta pede de uma vez tantas quantas estavam na tela", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a", "b"], "b"));
    fetchBookings.mockResolvedValueOnce(page(["c"], null));
    fetchBookings.mockResolvedValueOnce(page(["a", "b", "c"], null));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.data).toHaveLength(3));

    await act(async () => onReturn.refresh?.());

    expect(fetchBookings).toHaveBeenLastCalledWith(null, 3);
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("a volta à aba com Carregar mais a caminho espera ele terminar, e depois confere tudo", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const second = deferred<BookingsPage>();
    fetchBookings.mockResolvedValueOnce(page(["a"], "a"));
    fetchBookings.mockReturnValueOnce(second.promise);
    fetchBookings.mockResolvedValueOnce(page(["a", "b"], null));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    act(() => result.current.loadMore());
    act(() => onReturn.refresh?.());
    expect(fetchBookings).toHaveBeenCalledTimes(2);

    await act(async () => second.resolve(page(["b"], null)));

    expect(result.current.loadingMore).toBe(false);
    await waitFor(() => expect(fetchBookings).toHaveBeenCalledTimes(3));
    expect(fetchBookings).toHaveBeenLastCalledWith(null, 2);
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("um cancelamento que cruza a volta à aba confere de novo depois dele", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const answer = deferred<CancelBookingResult>();
    const stale = deferred<BookingsPage>();
    fetchBookings.mockResolvedValueOnce(page(["a"], null));
    fetchBookings.mockReturnValueOnce(stale.promise);
    fetchBookings.mockResolvedValueOnce({ bookings: [booking("a", "CANCELADA")], nextCursor: null });
    cancelBooking.mockReturnValue(answer.promise);

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).not.toBeNull());

    let cancelling: Promise<CancelBookingResult> = Promise.resolve({ ok: false, message: "" });
    act(() => {
      cancelling = result.current.cancelBooking("a");
    });
    act(() => onReturn.refresh?.());
    await act(async () => {
      answer.resolve({ ok: true, booking: booking("a", "CANCELADA") });
      await cancelling;
    });
    expect(result.current.data?.[0].status).toBe("CANCELADA");

    await act(async () => stale.resolve(page(["a"], null)));

    await waitFor(() => expect(fetchBookings).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(result.current.data?.[0].status).toBe("CANCELADA"));
  });

  it("cancelar uma reserva de uma página ainda não carregada a põe na lista", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a"], "a"));
    cancelBooking.mockResolvedValue({ ok: true, booking: booking("z", "CANCELADA") });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).not.toBeNull());
    await act(async () => {
      await result.current.cancelBooking("z");
    });

    expect(result.current.data?.map((item) => [item.id, item.status])).toEqual([
      ["a", "PENDENTE"],
      ["z", "CANCELADA"],
    ]);
  });

  it("conferir uma reserva busca a lista de novo, em silêncio, e diz o status dela", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a", "b"], null));
    fetchBookings.mockResolvedValueOnce({ bookings: [booking("a", "CONFIRMADA"), booking("b")], nextCursor: null });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).not.toBeNull());

    let status: Awaited<ReturnType<typeof result.current.checkStatus>> = null;
    await act(async () => {
      status = await result.current.checkStatus("a");
    });

    expect(status).toBe("CONFIRMADA");
    expect(result.current.loading).toBe(false);
    expect(result.current.data?.[0].status).toBe("CONFIRMADA");
  });

  it("conferir com a rede caída devolve null e deixa a lista como estava", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a"], null));
    fetchBookings.mockRejectedValueOnce(new Error("rede"));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).not.toBeNull());

    let status: Awaited<ReturnType<typeof result.current.checkStatus>> = "PENDENTE";
    await act(async () => {
      status = await result.current.checkStatus("a");
    });

    expect(status).toBeNull();
    expect(result.current.error).toBe(false);
    expect(result.current.data?.map((item) => item.id)).toEqual(["a"]);
  });

  it("Carregar mais acrescenta a página seguinte, sem repetir reserva", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a", "b"], "b"));
    fetchBookings.mockResolvedValueOnce(page(["b", "c"], null));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.loadingMore).toBe(false));

    expect(fetchBookings).toHaveBeenLastCalledWith("b");
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b", "c"]);
    expect(result.current.hasMore).toBe(false);
  });

  it("dois cliques seguidos em Carregar mais fazem um pedido só", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a"], "a"));
    const next = deferred<BookingsPage>();
    fetchBookings.mockReturnValueOnce(next.promise);

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    act(() => {
      result.current.loadMore();
      result.current.loadMore();
    });
    await act(async () => next.resolve(page(["b"], null)));

    expect(fetchBookings).toHaveBeenCalledTimes(2);
    expect(result.current.data?.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("uma falha no Carregar mais mantém a lista e avisa", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValueOnce(page(["a"], "a"));
    fetchBookings.mockRejectedValueOnce(new Error("rede"));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.moreError).toBe(true));

    expect(result.current.data?.map((item) => item.id)).toEqual(["a"]);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.error).toBe(false);
  });

  it("com erro, Tentar novamente busca de novo", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockRejectedValueOnce(new Error("rede"));
    fetchBookings.mockResolvedValueOnce(page([], null));

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.data).toEqual([]));
    expect(result.current.error).toBe(false);
  });

  it("ao entrar com a página aberta, busca sem recarregar", async () => {
    fetchBookings.mockResolvedValue(page(["a"], null));
    const { result, rerender } = renderHook(() => useBookings());
    expect(fetchBookings).not.toHaveBeenCalled();

    auth.guest = { email: "ana@exemplo.com" };
    rerender();

    await waitFor(() => expect(result.current.data?.map((item) => item.id)).toEqual(["a"]));
  });

  it("a resposta da conta anterior não aparece depois de sair", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const late = deferred<BookingsPage>();
    fetchBookings.mockReturnValueOnce(late.promise);

    const { result, rerender } = renderHook(() => useBookings());
    auth.guest = null;
    rerender();
    await act(async () => late.resolve(page(["a"], null)));

    expect(result.current.data).toBeNull();
  });

  it("substitui a reserva na lista após o cancelamento confirmado", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValue(page(["a", "b"], null));
    const cancelled = { ...booking("a"), status: "CANCELADA" as const };
    cancelBooking.mockResolvedValue({ ok: true, booking: cancelled });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).toHaveLength(2));

    await act(async () => {
      await result.current.cancelBooking("a");
    });

    expect(cancelBooking).toHaveBeenCalledWith("a");
    expect(result.current.data?.map((item) => item.status)).toEqual([
      "CANCELADA",
      "PENDENTE",
    ]);
    expect(fetchBookings).toHaveBeenCalledTimes(1);
  });

  it("não altera a lista quando a API rejeita o cancelamento", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValue(page(["a"], null));
    cancelBooking.mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado. Fale com a recepção.",
    });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    let response: Awaited<ReturnType<typeof result.current.cancelBooking>> | undefined;
    await act(async () => {
      response = await result.current.cancelBooking("a");
    });

    expect(response).toEqual({
      ok: false,
      message: "Prazo de cancelamento encerrado. Fale com a recepção.",
    });
    expect(result.current.data?.[0].status).toBe("PENDENTE");
  });

  it.each([404, 409] as const)(
    "recarrega a lista após o erro HTTP %i no cancelamento",
    async (status) => {
      auth.guest = { email: "ana@exemplo.com" };
      fetchBookings
        .mockResolvedValueOnce(page(["a"], null))
        .mockResolvedValueOnce({
          bookings: [booking("a", "CANCELADA")],
          nextCursor: null,
        });
      cancelBooking.mockResolvedValue({
        ok: false,
        message: "A reserva não pode mais ser cancelada.",
        status,
      });

      const { result } = renderHook(() => useBookings());
      await waitFor(() => expect(result.current.data).toHaveLength(1));

      await act(async () => {
        await result.current.cancelBooking("a");
      });

      await waitFor(() =>
        expect(result.current.data?.[0].status).toBe("CANCELADA"),
      );
      expect(fetchBookings).toHaveBeenCalledTimes(2);
    },
  );

  it("a lista fica na tela enquanto recarrega depois do 409", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const reload = deferred<BookingsPage>();
    fetchBookings
      .mockResolvedValueOnce(page(["a"], null))
      .mockReturnValueOnce(reload.promise);
    cancelBooking.mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado. Fale com a recepção.",
      status: 409,
    });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    await act(async () => {
      await result.current.cancelBooking("a");
    });

    expect(fetchBookings).toHaveBeenCalledTimes(2);
    expect(result.current.data?.map(({ id }) => id)).toEqual(["a"]);
    expect(result.current.loading).toBe(false);

    await act(async () => {
      reload.resolve(page(["a", "b"], null));
    });
    expect(result.current.data?.map(({ id }) => id)).toEqual(["a", "b"]);
  });

  it("se a recarga depois do 409 falhar, a lista continua sem aviso de erro", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings
      .mockResolvedValueOnce(page(["a"], null))
      .mockRejectedValueOnce(new Error("rede"));
    cancelBooking.mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado. Fale com a recepção.",
      status: 409,
    });

    const { result } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    await act(async () => {
      await result.current.cancelBooking("a");
    });
    await waitFor(() => expect(fetchBookings).toHaveBeenCalledTimes(2));

    expect(result.current.data?.map(({ id }) => id)).toEqual(["a"]);
    expect(result.current.error).toBe(false);
  });

  it("descarta a resposta do cancelamento depois de trocar de conta", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValue(page(["a"], null));
    const pending = deferred<CancelBookingResult>();
    cancelBooking.mockReturnValue(pending.promise);

    const { result, rerender } = renderHook(() => useBookings());
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    const cancellation = result.current.cancelBooking("a");
    auth.guest = null;
    rerender();

    await act(async () => {
      pending.resolve({ ok: true, booking: { ...booking("a"), status: "CANCELADA" } });
      await cancellation;
    });

    expect(result.current.data).toBeNull();
  });
});
