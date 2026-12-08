// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, BookingsPage } from "@/app/_shared/lib/api/endpoints/bookings";

const { auth, fetchBookings } = vi.hoisted(() => ({
  auth: { guest: null as { email: string } | null },
  fetchBookings: vi.fn(),
}));

vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => auth,
}));

vi.mock("@/app/_shared/lib/api/endpoints/bookings", () => ({ fetchBookings, BOOKINGS_MAX_PAGE_SIZE: 50 }));

import { useRecentBookings } from "./useRecentBookings";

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

function page(ids: string[], nextCursor: string | null = null): BookingsPage {
  return { bookings: ids.map(booking), nextCursor };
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
  vi.restoreAllMocks();
});

describe("useRecentBookings", () => {
  it("sem ninguém logado não pergunta à API", () => {
    const { result } = renderHook(() => useRecentBookings(true));

    expect(fetchBookings).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it("logado, pede uma página de 50 e diz se há mais", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockResolvedValue(page(["a", "b"], "cursor"));

    const { result } = renderHook(() => useRecentBookings(true));

    await waitFor(() => expect(result.current?.bookings.map((b) => b.id)).toEqual(["a", "b"]));
    expect(result.current?.more).toBe(true);
    expect(fetchBookings).toHaveBeenCalledWith(null, 50);
  });

  it("erro deixa null, sem erro solto", async () => {
    const consoleError = vi.spyOn(console, "error");
    auth.guest = { email: "ana@exemplo.com" };
    fetchBookings.mockRejectedValue(new Error("rede"));

    const { result } = renderHook(() => useRecentBookings(true));
    await waitFor(() => expect(fetchBookings).toHaveBeenCalledTimes(1));
    await act(async () => {});

    expect(result.current).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("trocar de conta descarta a resposta atrasada da anterior", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const late = deferred<BookingsPage>();
    fetchBookings.mockReturnValueOnce(late.promise);
    fetchBookings.mockResolvedValueOnce(page(["bia"]));

    const { result, rerender } = renderHook(() => useRecentBookings(true));
    auth.guest = { email: "bia@exemplo.com" };
    rerender();
    await waitFor(() => expect(result.current?.bookings[0]?.id).toBe("bia"));

    await act(async () => late.resolve(page(["ana"])));
    expect(result.current?.bookings[0]?.id).toBe("bia");
  });

  it("com o painel fechado não pergunta à API", () => {
    auth.guest = { email: "ana@exemplo.com" };

    renderHook(() => useRecentBookings(false));

    expect(fetchBookings).not.toHaveBeenCalled();
  });

  it("cada abertura pergunta de novo e mostra a anterior enquanto espera", async () => {
    auth.guest = { email: "ana@exemplo.com" };
    const second = deferred<BookingsPage>();
    fetchBookings.mockResolvedValueOnce(page(["a"]));
    fetchBookings.mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook(({ open }) => useRecentBookings(open), {
      initialProps: { open: true },
    });
    await waitFor(() => expect(result.current?.bookings[0]?.id).toBe("a"));

    rerender({ open: false });
    rerender({ open: true });
    expect(fetchBookings).toHaveBeenCalledTimes(2);
    expect(result.current?.bookings[0]?.id).toBe("a");

    await act(async () => second.resolve(page(["b"])));
    expect(result.current?.bookings[0]?.id).toBe("b");
  });
});
