// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import type { PixPaymentResult } from "@/app/_shared/lib/api/endpoints/payments";

const { requestPixPayment } = vi.hoisted(() => ({ requestPixPayment: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/payments", () => ({ requestPixPayment }));

import { usePixFlow } from "./usePixFlow";

/* "Hoje" é 7 dez 2026; a reserva é pendente e ainda não começou. */
function booking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "r1",
    status: "PENDENTE",
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 34800,
    accommodation: { code: "falesia", name: "Suíte Falésia", photoUrl: "/photos/falesia.webp" },
    ...overrides,
  };
}

const PAYMENT = {
  link: "http://localhost:5173/pix?token=abc",
  qrCode: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
  total: 34800,
  expiresAt: "2026-12-07T12:30:00Z",
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  requestPixPayment.mockReset();
  vi.useRealTimers();
});

describe("usePixFlow", () => {
  it("só a pendente que ainda não começou pode pagar", () => {
    expect(renderHook(() => usePixFlow(booking())).result.current.canPay).toBe(true);
    expect(renderHook(() => usePixFlow(booking({ status: "CONFIRMADA" }))).result.current.canPay).toBe(false);
    expect(renderHook(() => usePixFlow(booking({ status: "CANCELADA" }))).result.current.canPay).toBe(false);
    expect(renderHook(() => usePixFlow(booking({ checkIn: "2026-12-01" }))).result.current.canPay).toBe(false);
  });

  it("abrir pede o QR code e mostra quando chega", async () => {
    let answer: (value: PixPaymentResult) => void = () => {};
    requestPixPayment.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result } = renderHook(() => usePixFlow(booking()));

    act(() => void result.current.toggle());
    expect(result.current.requesting).toBe(true);
    expect(result.current.open).toBe(false);

    await act(async () => answer({ ok: true, payment: PAYMENT }));

    expect(requestPixPayment).toHaveBeenCalledWith("r1");
    expect(result.current.requesting).toBe(false);
    expect(result.current.open).toBe(true);
    expect(result.current.payment).toEqual(PAYMENT);
  });

  it("dois cliques seguidos fazem um pedido só", async () => {
    requestPixPayment.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => usePixFlow(booking()));

    act(() => {
      void result.current.toggle();
      void result.current.toggle();
    });

    expect(requestPixPayment).toHaveBeenCalledTimes(1);
  });

  it("a recusa mostra a frase da API e não abre", async () => {
    requestPixPayment.mockResolvedValue({ ok: false, message: "A reserva não está pendente." });
    const { result } = renderHook(() => usePixFlow(booking()));

    await act(async () => result.current.toggle());

    expect(result.current.open).toBe(false);
    expect(result.current.error).toBe("A reserva não está pendente.");
  });

  it("fechar e abrir de novo, com o link ainda valendo, não pede outro", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const { result } = renderHook(() => usePixFlow(booking()));

    await act(async () => result.current.toggle());
    await act(async () => result.current.toggle());
    expect(result.current.open).toBe(false);
    await act(async () => result.current.toggle());

    expect(result.current.open).toBe(true);
    expect(requestPixPayment).toHaveBeenCalledTimes(1);
  });

  it("com o link vencido, abrir pede um novo", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const { result } = renderHook(() => usePixFlow(booking()));

    await act(async () => result.current.toggle());
    await act(async () => result.current.toggle());
    vi.setSystemTime(new Date("2026-12-07T12:30:00Z"));
    await act(async () => result.current.toggle());

    expect(requestPixPayment).toHaveBeenCalledTimes(2);
  });

  it("Já paguei, ainda pendente: diz que o pagamento não chegou", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const onCheck = vi.fn().mockResolvedValue("pending");
    const { result } = renderHook(() => usePixFlow(booking(), onCheck));
    await act(async () => result.current.toggle());

    await act(async () => result.current.check());

    expect(onCheck).toHaveBeenCalledWith("r1");
    expect(result.current.checking).toBe(false);
    expect(result.current.note).toBe("Ainda não recebemos o pagamento. Confirme pelo link e tente de novo.");
  });

  it("Já paguei com falha na conferência pede para tentar de novo", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const { result } = renderHook(() => usePixFlow(booking(), vi.fn().mockResolvedValue("failed")));
    await act(async () => result.current.toggle());

    await act(async () => result.current.check());

    expect(result.current.note).toBe("Não foi possível conferir o pagamento agora. Tente de novo.");
  });

  it("Já paguei e pago: sem frase (o bilhete muda de grupo)", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const { result } = renderHook(() => usePixFlow(booking(), vi.fn().mockResolvedValue("paid")));
    await act(async () => result.current.toggle());

    await act(async () => result.current.check());

    expect(result.current.note).toBeNull();
  });

  it("a pendente que começa hoje (em Atenas) ainda pode pagar", () => {
    expect(renderHook(() => usePixFlow(booking({ checkIn: "2026-12-07" }))).result.current.canPay).toBe(true);
  });

  /* O link vence às 12:30:00; a margem de reaproveitar é de 60 s. */
  it.each([
    ["12:28:59", 1],
    ["12:29:00", 2],
    ["12:29:01", 2],
  ])("reabrir às %s faz %i pedido(s) no total", async (time, calls) => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const { result } = renderHook(() => usePixFlow(booking()));

    await act(async () => result.current.toggle());
    await act(async () => result.current.toggle());
    vi.setSystemTime(new Date(`2026-12-07T${time}Z`));
    await act(async () => result.current.toggle());

    expect(result.current.open).toBe(true);
    expect(requestPixPayment).toHaveBeenCalledTimes(calls);
  });

  it("a resposta que chega depois de o bilhete sair da tela é descartada sem erro", async () => {
    const errors = vi.spyOn(console, "error");
    let answer: (value: PixPaymentResult) => void = () => {};
    requestPixPayment.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result, unmount } = renderHook(() => usePixFlow(booking()));

    act(() => void result.current.toggle());
    unmount();
    await act(async () => answer({ ok: true, payment: PAYMENT }));

    // O último estado desenhado continua o de antes da resposta.
    expect(result.current.payment).toBeNull();
    expect(result.current.open).toBe(false);
    expect(errors).not.toHaveBeenCalled();
  });
});
