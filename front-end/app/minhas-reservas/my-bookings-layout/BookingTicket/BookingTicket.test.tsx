// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import BookingTicket from "./BookingTicket";

/* Uma reserva confirmada da Suíte Falésia, 11 dias depois de "hoje". */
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

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("BookingTicket", () => {
  it("a capa mostra a próxima estadia com a contagem, os dias e o total", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} cover />);

    expect(screen.getByRole("heading", { level: 2, name: "Suíte Falésia" })).toBeTruthy();
    expect(screen.getByText("Próxima estadia")).toBeTruthy();
    expect(screen.getByText("Confirmada")).toBeTruthy();
    expect(screen.getByText("Em 11 dias")).toBeTruthy();
    expect(screen.getByText("18 dez")).toBeTruthy();
    expect(screen.getByText("Sex")).toBeTruthy();
    expect(screen.getByText("24 dez")).toBeTruthy();
    expect(screen.getByText("Qui")).toBeTruthy();
    expect(screen.getByText("6 noites")).toBeTruthy();
    expect(screen.getByText("2 hóspedes · R$ 52.200")).toBeTruthy();
  });

  it("fora da capa o nome é um h3 e não há o rótulo de próxima estadia", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 3, name: "Suíte Falésia" })).toBeTruthy();
    expect(screen.queryByText("Próxima estadia")).toBeNull();
  });

  it("a pendente diz que aguarda pagamento, sem contagem e sem PIX", () => {
    render(<BookingTicket booking={booking({ status: "PENDENTE" })} onCancel={vi.fn()} />);

    expect(screen.getByText("Aguardando pagamento")).toBeTruthy();
    expect(screen.queryByText(/^Em \d+ dias$/)).toBeNull();
    expect(screen.queryByText(/pix/i)).toBeNull();
    expect(screen.getByRole("button", { name: /Cancelar reserva/ })).toBeTruthy();
  });

  it("uma estadia que já passou não oferece cancelar", () => {
    const past = booking({ checkIn: "2026-11-02", checkOut: "2026-11-05" });
    render(<BookingTicket booking={past} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Cancelar reserva/ })).toBeNull();
    expect(screen.queryByText(/^Em \d+ dias$/)).toBeNull();
  });

  it("cancela pela confirmação no próprio bilhete e avisa a página uma vez", async () => {
    const onCancel = vi
      .fn<(id: string) => Promise<CancelBookingResult>>()
      .mockResolvedValue({ ok: true, booking: booking({ status: "CANCELADA" }) });
    const onCancelled = vi.fn();
    render(<BookingTicket booking={booking()} onCancel={onCancel} onCancelled={onCancelled} cover />);

    fireEvent.click(screen.getByRole("button", { name: /Cancelar reserva/ }));
    const prompt = screen.getByText(/^Cancelar a reserva: Suíte Falésia\?/);
    expect(document.activeElement).toBe(prompt);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Confirmar cancelamento/ }));
    });

    expect(onCancel).toHaveBeenCalledWith("r1");
    expect(onCancelled).toHaveBeenCalledTimes(1);
  });

  it("Voltar fecha a confirmação e devolve o foco ao botão", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /Cancelar reserva/ }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Cancelar reserva/ }));
  });

  it("uma recusa da API aparece como alerta no bilhete", async () => {
    const onCancel = vi
      .fn<(id: string) => Promise<CancelBookingResult>>()
      .mockResolvedValue({ ok: false, message: "Prazo encerrado.", status: 409 });
    render(<BookingTicket booking={booking()} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole("button", { name: /Cancelar reserva/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Confirmar cancelamento/ }));
    });

    expect(screen.getByRole("alert").textContent).toBe("Prazo encerrado.");
  });
});
