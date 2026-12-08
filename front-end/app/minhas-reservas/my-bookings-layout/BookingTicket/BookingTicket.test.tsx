// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FAILED_MS, HOLD_MS } from "@/app/_shared/hold/danger-hold";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";

const { requestPixPayment } = vi.hoisted(() => ({ requestPixPayment: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/payments", () => ({ requestPixPayment }));

import BookingTicket from "./BookingTicket";

const PAYMENT = {
  link: "http://localhost:5173/pix?token=abc",
  qrCode: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
  total: 52200,
  expiresAt: "2026-12-07T12:30:00Z",
};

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
  it("a capa mostra a próxima estadia com os dias e o total", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} cover />);

    expect(screen.getByRole("heading", { level: 2, name: "Suíte Falésia" })).toBeTruthy();
    expect(screen.getByText("Próxima estadia")).toBeTruthy();
    expect(screen.getByText("18 dez")).toBeTruthy();
    expect(screen.getByText("Sex")).toBeTruthy();
    expect(screen.getByText("24 dez")).toBeTruthy();
    expect(screen.getByText("Qui")).toBeTruthy();
    expect(screen.getByText("6 noites")).toBeTruthy();
    expect(screen.getByText("2 hóspedes · R$ 52.200")).toBeTruthy();
  });

  it("fora da capa o nome é um h3, sem o rótulo de próxima estadia, com o status e a contagem", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} />);

    expect(screen.getByRole("heading", { level: 3, name: "Suíte Falésia" })).toBeTruthy();
    expect(screen.queryByText("Próxima estadia")).toBeNull();
    expect(screen.getByText("Confirmada")).toBeTruthy();
    expect(screen.getByText("Em 11 dias")).toBeTruthy();
  });

  it("a pendente diz que aguarda pagamento, sem contagem, e oferece pagar com PIX", () => {
    render(<BookingTicket booking={booking({ status: "PENDENTE" })} onCancel={vi.fn()} />);

    expect(screen.getByText("Aguardando pagamento")).toBeTruthy();
    expect(screen.queryByText(/^Em \d+ dias$/)).toBeNull();
    const pay = screen.getByRole("button", { name: /^Pagar com PIX: Suíte Falésia/ });
    expect(pay.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("button", { name: /^Segure para cancelar: Suíte Falésia/ })).toBeTruthy();
    expect(screen.getByText("Ainda não foi paga: não há valor a reembolsar.")).toBeTruthy();
  });

  it("a confirmada não oferece PIX", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Pagar com PIX/ })).toBeNull();
  });

  it("Pagar com PIX abre o QR code, o link e o Já paguei", async () => {
    requestPixPayment.mockResolvedValue({ ok: true, payment: PAYMENT });
    const onCheckPayment = vi.fn().mockResolvedValue("pending");
    render(
      <BookingTicket booking={booking({ status: "PENDENTE" })} onCancel={vi.fn()} onCheckPayment={onCheckPayment} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Pagar com PIX/ }));
    });

    expect(screen.getByRole("button", { name: /^Pagar com PIX/ }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("img", { name: "QR code do pagamento PIX" }).getAttribute("src")).toBe(PAYMENT.qrCode);
    expect(screen.getByText("Leia o QR code com o celular para confirmar o pagamento.")).toBeTruthy();
    // O bilhete já mostra o total (no alto e no canhoto): o PIX não o repete.
    expect(document.querySelector("[data-pix-total]")).toBeNull();
    expect(screen.getByRole("link", { name: "Abrir o link do pagamento (abre em outra aba)" }).getAttribute("href")).toBe(PAYMENT.link);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Já paguei" }));
    });

    expect(onCheckPayment).toHaveBeenCalledWith("r1");
    expect(screen.getByText("Ainda não recebemos o pagamento. Confirme pelo link e tente de novo.")).toBeTruthy();
  });

  it("sem QR code, a frase da API aparece como alerta", async () => {
    requestPixPayment.mockResolvedValue({ ok: false, message: "A reserva não está pendente." });
    render(<BookingTicket booking={booking({ status: "PENDENTE" })} onCancel={vi.fn()} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Pagar com PIX/ }));
    });

    expect(screen.getByRole("alert").textContent).toBe("A reserva não está pendente.");
  });

  it("uma estadia que já passou não oferece cancelar", () => {
    const past = booking({ checkIn: "2026-11-02", checkOut: "2026-11-05" });
    render(<BookingTicket booking={past} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Segure para cancelar/ })).toBeNull();
    expect(screen.queryByText(/prazo para cancelar/)).toBeNull();
    expect(screen.queryByText(/^Em \d+ dias$/)).toBeNull();
  });

  it("na capa, nem o 'Confirmada' nem a contagem: a foto fica limpa", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} cover />);

    expect(screen.queryByText("Confirmada")).toBeNull();
    expect(screen.queryByText("Em 11 dias")).toBeNull();
  });

  it("na capa, a pendente ainda diz que aguarda pagamento: é uma ação a fazer", () => {
    render(<BookingTicket booking={booking({ status: "PENDENTE" })} onCancel={vi.fn()} cover />);

    expect(screen.getByText("Aguardando pagamento")).toBeTruthy();
  });

  it("cancelar é segurar a pílula, com o prazo do reembolso embaixo", () => {
    render(<BookingTicket booking={booking()} onCancel={vi.fn()} cover />);

    const pill = screen.getByRole("button", { name: /^Segure para cancelar: Suíte Falésia/ });
    const note = screen.getByText("Cancelando até 15 de dezembro, às 15h, o valor total é reembolsado.");
    expect(pill.getAttribute("aria-describedby")?.split(" ")).toContain(note.id);
    expect(screen.queryByRole("button", { name: /Confirmar cancelamento/ })).toBeNull();
  });

  it("depois do prazo, a frase de quando ele terminou fica no lugar da pílula", () => {
    const late = booking({ checkIn: "2026-12-09", checkOut: "2026-12-12" });
    render(<BookingTicket booking={late} onCancel={vi.fn()} cover />);

    expect(screen.queryByRole("button", { name: /Segure para cancelar/ })).toBeNull();
    expect(screen.getByText("O prazo para cancelar terminou em 6 de dezembro, às 15h.")).toBeTruthy();
  });

  describe("segurando", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["Date", "setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
      });
      vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    });

    /* A pílula: o nome dela muda com o estado ("Segure…", "Reserva cancelada"). */
    function pill() {
      return document.querySelector<HTMLButtonElement>("button[data-state]")!;
    }

    async function holdToCancel() {
      fireEvent.keyDown(pill(), { key: "Enter" });
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS);
      });
    }

    it("segurar até o fim cancela no próprio bilhete e avisa a página uma vez", async () => {
      const onCancel = vi
        .fn<(id: string) => Promise<CancelBookingResult>>()
        .mockResolvedValue({ ok: true, booking: booking({ status: "CANCELADA" }) });
      const onCancelled = vi.fn();
      render(<BookingTicket booking={booking()} onCancel={onCancel} onCancelled={onCancelled} cover />);

      await holdToCancel();

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledWith("r1");
      expect(onCancelled).toHaveBeenCalledTimes(1);
      expect(pill().getAttribute("data-state")).toBe("done");
      expect(pill().getAttribute("aria-label")).toMatch(/^Reserva cancelada: Suíte Falésia/);
    });

    it("soltar antes do fim não cancela", async () => {
      const onCancel = vi.fn();
      render(<BookingTicket booking={booking()} onCancel={onCancel} />);

      fireEvent.keyDown(pill(), { key: "Enter" });
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS / 2);
      });
      fireEvent.keyUp(pill(), { key: "Enter" });
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS);
      });

      expect(onCancel).not.toHaveBeenCalled();
      expect(pill().getAttribute("data-state")).toBe("idle");
    });

    it("uma recusa da API (409) aparece como alerta e a pílula volta ao repouso", async () => {
      const onCancel = vi
        .fn<(id: string) => Promise<CancelBookingResult>>()
        .mockResolvedValue({ ok: false, message: "Prazo de cancelamento encerrado.", status: 409 });
      render(<BookingTicket booking={booking()} onCancel={onCancel} />);

      await holdToCancel();

      expect(screen.getByRole("alert").textContent).toBe("Prazo de cancelamento encerrado.");
      expect(pill().getAttribute("data-state")).toBe("failed");

      act(() => {
        vi.advanceTimersByTime(FAILED_MS);
      });
      expect(pill().getAttribute("data-state")).toBe("idle");
    });
  });
});
