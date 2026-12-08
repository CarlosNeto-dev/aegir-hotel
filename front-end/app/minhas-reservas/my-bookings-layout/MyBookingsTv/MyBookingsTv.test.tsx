// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS } from "@/app/_shared/hold/hold-machine";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";
import type { BookingGroups } from "@/app/minhas-reservas/my-bookings-layout/my-bookings-utils";

const { requestPixPayment } = vi.hoisted(() => ({ requestPixPayment: vi.fn() }));

vi.mock("@/app/_shared/lib/api/endpoints/payments", () => ({ requestPixPayment }));

import MyBookingsTv from "./MyBookingsTv";

/* Uma reserva; cada teste troca só o que importa para ele. */
function booking(id: string, name: string, overrides: Partial<Booking> = {}): Booking {
  return {
    id,
    status: "CONFIRMADA",
    checkIn: "2026-12-18",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 52200,
    accommodation: { code: id, name, photoUrl: `/photos/${id}.webp` },
    ...overrides,
  };
}

const NEXT = booking("falesia", "Suíte Falésia");
const PENDING = booking("enseada", "Villa Enseada", {
  status: "PENDENTE",
  checkIn: "2027-01-10",
  checkOut: "2027-01-14",
});
const PAST = booking("praia", "Pavilhão da Praia", { checkIn: "2026-11-02", checkOut: "2026-11-05" });

function groups(overrides: Partial<BookingGroups> = {}): BookingGroups {
  return {
    toPay: [PENDING],
    upcoming: [],
    past: [PAST],
    cancelled: [
      booking("c1", "Suíte Falésia", { status: "CANCELADA" }),
      booking("c2", "Villa Enseada", { status: "CANCELADA" }),
    ],
    ...overrides,
  };
}

/* Uma tecla do controle, disparada onde o foco está, como na TV. */
function press(key: string): void {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

function activeCard(): HTMLElement {
  return screen.getByRole("article");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("MyBookingsTv", () => {
  it("começa no primeiro postal, com o foco nele", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    expect(activeCard().getAttribute("aria-current")).toBe("true");
    screen.getByRole("heading", { level: 2, name: "Suíte Falésia" });
    expect(document.activeElement).toBe(activeCard());
  });

  it("◀ ▶ trocam de postal, sem dar a volta no fim", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    press("ArrowRight");
    screen.getByRole("heading", { level: 2, name: "Villa Enseada" });

    press("ArrowRight");
    press("ArrowRight");
    screen.getByRole("heading", { level: 2, name: "Pavilhão da Praia" });

    press("ArrowLeft");
    screen.getByRole("heading", { level: 2, name: "Villa Enseada" });
    expect(document.activeElement).toBe(activeCard());
  });

  it("a frente da confirmada tem a contagem, a frase, o carimbo e os dados", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    screen.getByText("Em 11 dias");
    screen.getByText("Reserva confirmada. Guarde este cartão até a chegada.");
    within(activeCard()).getByText("Milos");
    screen.getByText("18 dez");
    screen.getByText("Sex, 18 dez");
    screen.getByText("Qui, 24 dez");
    screen.getByText("2 · 6 noites");
    screen.getByText("R$ 52.200");
    screen.getByText("Chegada");
    screen.getByText("Saída");
    screen.getByText("Hóspedes");
    screen.getByText("Total");
  });

  it("a pendente diz que aguarda pagamento, sem contagem, e leva o carimbo A pagar", () => {
    render(<MyBookingsTv next={null} groups={groups()} onCancel={vi.fn()} />);

    screen.getByRole("heading", { level: 2, name: "Villa Enseada" });
    screen.getByText("Aguardando pagamento");
    expect(screen.queryByText(/^Em \d+ dias/)).toBeNull();
    expect(screen.getAllByText("A pagar").length).toBeGreaterThan(0);
  });

  it("na pendente, ▼ desce a Pagar com PIX, que vira o postal para o QR code, sem link", async () => {
    requestPixPayment.mockResolvedValue({
      ok: true,
      payment: { link: "http://localhost:5173/pix?token=abc", qrCode: "data:image/svg+xml,x", total: 34800, expiresAt: "2026-12-07T12:30:00Z" },
    });
    const onCheckPayment = vi.fn().mockResolvedValue("pending");
    render(<MyBookingsTv next={null} groups={groups()} onCancel={vi.fn()} onCheckPayment={onCheckPayment} />);

    press("ArrowDown");
    const pay = screen.getByRole("button", { name: /^Pagar com PIX: Villa Enseada/ });
    expect(document.activeElement).toBe(pay);
    await act(async () => {
      fireEvent.click(pay);
    });

    expect(activeCard().querySelector("[data-side]")?.getAttribute("data-side")).toBe("back");
    screen.getByRole("img", { name: "QR code do pagamento PIX" });
    expect(screen.queryByRole("link", { name: /^Abrir o link do pagamento/ })).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Já paguei" }));
    });
    expect(onCheckPayment).toHaveBeenCalledWith("enseada");
    screen.getByText("Ainda não recebemos o pagamento. Confirme pelo link e tente de novo.");

    press("Escape");
    press("Escape");
    expect(activeCard().querySelector("[data-side]")?.getAttribute("data-side")).toBe("front");
  });

  it("OK vira o postal, e Voltar o desvira antes de sair", () => {
    const onExit = vi.fn();
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} onExit={onExit} />);

    press("Enter");
    expect(activeCard().querySelector("[data-side]")?.getAttribute("data-side")).toBe("back");

    press("Escape");
    expect(activeCard().querySelector("[data-side]")?.getAttribute("data-side")).toBe("front");
    expect(onExit).not.toHaveBeenCalled();

    press("Escape");
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("▼ desce à pílula de cancelar, e Voltar sobe de novo ao postal", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    press("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Segure OK para cancelar: Suíte Falésia/ }));
    screen.getByText("Cancelando até 15 de dezembro, às 15h, o valor total é reembolsado.");

    press("Escape");
    expect(document.activeElement).toBe(activeCard());
  });

  it("nas ações, ◀ ▶ andam entre os botões sem trocar de postal", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    press("ArrowDown");
    press("ArrowLeft");

    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Virar o cartão/ }));
    screen.getByRole("heading", { level: 2, name: "Suíte Falésia" });
  });

  describe("segurando OK", () => {
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ["Date", "setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
      });
      vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
    });

    function pill(): HTMLButtonElement {
      return document.querySelector<HTMLButtonElement>("button[data-state]")!;
    }

    it("segurar OK na pílula até o fim cancela, uma vez", async () => {
      const onCancel = vi
        .fn<(id: string) => Promise<CancelBookingResult>>()
        .mockResolvedValue({ ok: true, booking: { ...NEXT, status: "CANCELADA" } });
      const onCancelled = vi.fn();
      render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={onCancel} onCancelled={onCancelled} />);

      press("ArrowDown");
      press("Enter");
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS.danger);
      });

      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledWith("falesia");
      expect(onCancelled).toHaveBeenCalledTimes(1);
      expect(pill().getAttribute("data-state")).toBe("done");
    });

    it("Voltar no meio solta a pílula e sobe ao postal, sem cancelar", async () => {
      const onCancel = vi.fn();
      render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={onCancel} />);

      press("ArrowDown");
      press("Enter");
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS.danger / 2);
      });
      press("Escape");
      await act(async () => {
        vi.advanceTimersByTime(HOLD_MS.danger);
      });

      expect(onCancel).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(activeCard());
      expect(pill().getAttribute("data-state")).toBe("idle");
    });
  });

  it("uma confirmada depois do prazo diz quando ele terminou, sem a pílula", () => {
    const late = booking("falesia", "Suíte Falésia", { checkIn: "2026-12-09", checkOut: "2026-12-12" });
    render(<MyBookingsTv next={late} groups={groups()} onCancel={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /Segure OK para cancelar/ })).toBeNull();
    screen.getByText("O prazo para cancelar terminou em 6 de dezembro, às 15h.");
  });

  it("uma estadia que já passou não oferece cancelar", () => {
    render(<MyBookingsTv next={null} groups={groups({ toPay: [] })} onCancel={vi.fn()} />);

    screen.getByRole("heading", { level: 2, name: "Pavilhão da Praia" });
    expect(screen.queryByRole("button", { name: /cancelar/i })).toBeNull();
    expect(screen.queryByText(/prazo para cancelar/)).toBeNull();
  });

  it("as canceladas ficam numa pilha à parte, com o carimbo e a contagem", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} />);

    screen.getByText("2 canceladas");
    expect(screen.getAllByText("Cancelada").length).toBe(2);
  });

  it("só com canceladas, diz que não há reserva ativa", () => {
    render(<MyBookingsTv next={null} groups={groups({ toPay: [], past: [] })} onCancel={vi.fn()} />);

    expect(screen.queryByRole("article")).toBeNull();
    screen.getByText("Nenhuma reserva ativa.");
  });

  it("com um painel aberto, as teclas são do painel", () => {
    render(<MyBookingsTv next={NEXT} groups={groups()} onCancel={vi.fn()} paused />);

    press("ArrowRight");

    screen.getByRole("heading", { level: 2, name: "Suíte Falésia" });
  });
});
