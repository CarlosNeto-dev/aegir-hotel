// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import { useCancelFlow } from "./useCancelFlow";

/* Uma reserva futura da Suíte Falésia; cada teste troca só o que importa. */
function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "r1",
    status: "CONFIRMADA",
    checkIn: "2026-12-18",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 52200,
    accommodation: { code: "suite-falesia", name: "Suíte Falésia", photoUrl: "/photos/a.webp" },
    ...overrides,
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
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useCancelFlow", () => {
  it("oferece cancelar uma pendente ou confirmada que ainda não começou", () => {
    const cancel = vi.fn();

    expect(renderHook(() => useCancelFlow(booking(), cancel)).result.current.canCancel).toBe(true);
    expect(
      renderHook(() => useCancelFlow(booking({ status: "PENDENTE" }), cancel)).result.current.canCancel,
    ).toBe(true);
  });

  it("não oferece cancelar uma cancelada", () => {
    const { result } = renderHook(() => useCancelFlow(booking({ status: "CANCELADA" }), vi.fn()));

    expect(result.current.canCancel).toBe(false);
  });

  it("não oferece cancelar uma estadia que já começou", () => {
    const started = booking({ checkIn: "2026-12-05", checkOut: "2026-12-09" });

    expect(renderHook(() => useCancelFlow(started, vi.fn())).result.current.canCancel).toBe(false);
  });

  it("pergunta com o nome da suíte na pendente", () => {
    const { result } = renderHook(() => useCancelFlow(booking({ status: "PENDENTE" }), vi.fn()));

    expect(result.current.prompt).toBe("Cancelar a reserva: Suíte Falésia?");
  });

  it("na confirmada, lembra o prazo do reembolso", () => {
    const { result } = renderHook(() => useCancelFlow(booking(), vi.fn()));

    expect(result.current.prompt).toBe(
      "Cancelar a reserva: Suíte Falésia? Até 72 horas antes do check-in, o valor total é reembolsado.",
    );
  });

  it("abre e volta da confirmação", () => {
    const { result } = renderHook(() => useCancelFlow(booking(), vi.fn()));

    act(() => result.current.open());
    expect(result.current.confirming).toBe(true);

    act(() => result.current.back());
    expect(result.current.confirming).toBe(false);
  });

  it("confirmar cancela a reserva e devolve true", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: true,
      booking: booking({ status: "CANCELADA" }),
    });
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));
    act(() => result.current.open());

    let done = false;
    await act(async () => {
      done = await result.current.confirm();
    });

    expect(done).toBe(true);
    expect(cancel).toHaveBeenCalledWith("r1");
    expect(result.current.confirming).toBe(false);
    expect(result.current.cancelling).toBe(false);
  });

  it("uma recusa da API mostra o motivo e devolve false", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado.",
      status: 409,
    });
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));
    act(() => result.current.open());

    let done = true;
    await act(async () => {
      done = await result.current.confirm();
    });

    expect(done).toBe(false);
    expect(result.current.error).toBe("Prazo de cancelamento encerrado.");
    expect(result.current.confirming).toBe(false);
  });

  it("abrir de novo apaga o motivo da recusa anterior", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado.",
      status: 409,
    });
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));
    act(() => result.current.open());
    await act(async () => {
      await result.current.confirm();
    });

    act(() => result.current.open());

    expect(result.current.error).toBeNull();
  });

  it("um segundo clique enquanto cancela não pede de novo, e Voltar espera", async () => {
    const answer = deferred<CancelBookingResult>();
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockReturnValue(answer.promise);
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));
    act(() => result.current.open());

    let first: Promise<boolean> = Promise.resolve(false);
    act(() => {
      first = result.current.confirm();
    });
    act(() => {
      void result.current.confirm();
      result.current.back();
    });

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(result.current.cancelling).toBe(true);
    expect(result.current.confirming).toBe(true);

    await act(async () => {
      answer.resolve({ ok: true, booking: booking({ status: "CANCELADA" }) });
      await first;
    });
  });
});
