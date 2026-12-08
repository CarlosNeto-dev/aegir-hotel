// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAILED_MS } from "@/app/_shared/hold/hold-machine";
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

/* A pílula cheia: o que o DangerHoldButton faz no fim de HOLD_MS. */
async function fill(flow: { current: ReturnType<typeof useCancelFlow> }) {
  act(() => {
    flow.current.dispatch("press");
  });
  await act(async () => {
    flow.current.dispatch("filled");
    await flow.current.send();
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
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
    expect(result.current.closed).toBeNull();
  });

  it("não oferece cancelar uma estadia que já começou", () => {
    const started = booking({ checkIn: "2026-12-05", checkOut: "2026-12-09" });
    const { result } = renderHook(() => useCancelFlow(started, vi.fn()));

    expect(result.current.canCancel).toBe(false);
    expect(result.current.closed).toBeNull();
  });

  it("confirmada depois do prazo: não oferece a pílula e diz quando ele terminou", () => {
    // Chegada dia 9: o prazo terminou dia 6 às 15h de Atenas.
    const late = booking({ checkIn: "2026-12-09", checkOut: "2026-12-12" });
    const { result } = renderHook(() => useCancelFlow(late, vi.fn()));

    expect(result.current.canCancel).toBe(false);
    expect(result.current.closed).toBe("O prazo para cancelar terminou em 6 de dezembro, às 15h.");
  });

  it("pendente perto da chegada ainda cancela: a pendente não tem prazo", () => {
    const late = booking({ status: "PENDENTE", checkIn: "2026-12-09", checkOut: "2026-12-12" });
    const { result } = renderHook(() => useCancelFlow(late, vi.fn()));

    expect(result.current.canCancel).toBe(true);
    expect(result.current.closed).toBeNull();
  });

  it("chegada hoje: a pendente ainda cancela, a confirmada não (o prazo já passou)", () => {
    const today = { checkIn: "2026-12-07", checkOut: "2026-12-10" };

    const pending = renderHook(() => useCancelFlow(booking({ status: "PENDENTE", ...today }), vi.fn())).result.current;
    expect(pending.canCancel).toBe(true);

    const confirmed = renderHook(() => useCancelFlow(booking(today), vi.fn())).result.current;
    expect(confirmed.canCancel).toBe(false);
    expect(confirmed.closed).not.toBeNull();
  });

  it("diz o que acontece: o prazo do reembolso na confirmada, nada a devolver na pendente", () => {
    expect(renderHook(() => useCancelFlow(booking(), vi.fn())).result.current.note).toBe(
      "Cancelando até 15 de dezembro, às 15h, o valor total é reembolsado.",
    );
    expect(renderHook(() => useCancelFlow(booking({ status: "PENDENTE" }), vi.fn())).result.current.note).toBe(
      "Ainda não foi paga: não há valor a reembolsar.",
    );
  });

  it("a pílula cheia cancela a reserva uma vez e avisa a página", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: true,
      booking: booking({ status: "CANCELADA" }),
    });
    const onCancelled = vi.fn();
    const { result } = renderHook(() => useCancelFlow(booking(), cancel, onCancelled));

    await fill(result);

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledWith("r1");
    expect(onCancelled).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe("done");
    expect(result.current.busy).toBe(true);
  });

  it("uma recusa da API (409) mostra o motivo e a pílula volta ao repouso", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: false,
      message: "Prazo de cancelamento encerrado.",
      status: 409,
    });
    const onCancelled = vi.fn();
    const { result } = renderHook(() => useCancelFlow(booking(), cancel, onCancelled));

    await fill(result);

    expect(onCancelled).not.toHaveBeenCalled();
    expect(result.current.error).toBe("Prazo de cancelamento encerrado.");
    expect(result.current.state).toBe("failed");

    act(() => {
      vi.advanceTimersByTime(FAILED_MS);
    });
    expect(result.current.state).toBe("idle");
    expect(result.current.busy).toBe(false);
  });

  it("um erro inesperado no envio não deixa a pílula presa em Cancelando", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockRejectedValue(new Error("quebrou"));
    const onCancelled = vi.fn();
    const { result } = renderHook(() => useCancelFlow(booking(), cancel, onCancelled));

    await fill(result);

    expect(onCancelled).not.toHaveBeenCalled();
    expect(result.current.state).toBe("failed");
    expect(result.current.error).toBe("Não foi possível cancelar a reserva. Tente de novo.");

    act(() => {
      vi.advanceTimersByTime(FAILED_MS);
    });
    expect(result.current.state).toBe("idle");
    expect(result.current.busy).toBe(false);
  });

  it("segurar de novo apaga o motivo da recusa anterior", async () => {
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockResolvedValue({
      ok: false,
      message: "Não foi possível cancelar agora.",
    });
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));
    await fill(result);

    act(() => {
      result.current.start();
    });

    expect(result.current.error).toBeNull();
  });

  it("um segundo envio enquanto cancela não pede de novo", async () => {
    const answer = deferred<CancelBookingResult>();
    const cancel = vi.fn<(id: string) => Promise<CancelBookingResult>>().mockReturnValue(answer.promise);
    const { result } = renderHook(() => useCancelFlow(booking(), cancel));

    let first: Promise<void> = Promise.resolve();
    act(() => {
      result.current.dispatch("press");
      result.current.dispatch("filled");
    });
    act(() => {
      first = result.current.send();
      void result.current.send();
    });

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(true);

    await act(async () => {
      answer.resolve({ ok: true, booking: booking({ status: "CANCELADA" }) });
      await first;
    });
  });
});
