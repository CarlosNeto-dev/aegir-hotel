// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS } from "@/app/_shared/hold/danger-hold";
import type { Booking, CancelBookingResult } from "@/app/_shared/lib/api/endpoints/bookings";

const { auth, panels, bookings, nextStay, screenMode, payments } = vi.hoisted(() => ({
  payments: { request: vi.fn() },
  auth: {
    guest: { email: "ana@exemplo.com" } as { email: string } | null,
    status: "ready" as "ready" | "loading",
  },
  panels: { openAccountView: vi.fn(), layer: null as string | null },
  bookings: {
    data: [] as Booking[] | null,
    error: false,
    loading: false,
    hasMore: false,
    loadingMore: false,
    moreError: false,
    retry: vi.fn(),
    loadMore: vi.fn(),
    cancelBooking: vi.fn(),
    checkStatus: vi.fn(),
  },
  nextStay: { value: null as Booking | null, calls: [] as [boolean, number | undefined][] },
  screenMode: { tv: false },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => auth,
}));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => panels,
}));
vi.mock("@/app/_shared/lib/section-nav", () => ({
  goToLanding: vi.fn(),
}));
vi.mock("@/app/_shared/lib/api/hooks/useBookings", () => ({
  useBookings: () => bookings,
}));
vi.mock("@/app/_shared/lib/api/hooks/useNextBooking", () => ({
  useNextBooking: (active: boolean, version?: number) => {
    nextStay.calls.push([active, version]);
    return nextStay.value;
  },
}));
vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => screenMode.tv }));
vi.mock("@/app/_shared/lib/device/useIdleHint", () => ({ useIdleHint: () => false }));
vi.mock("@/app/_shared/lib/api/endpoints/payments", () => ({ requestPixPayment: payments.request }));

import MyBookingsMain from "./MyBookingsMain";

/* Uma reserva; cada teste troca só o que importa para ele. "Hoje" é 7 dez 2026. */
function booking(id: string, name: string, overrides: Partial<Booking> = {}): Booking {
  return {
    id,
    status: "CONFIRMADA",
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 34800,
    accommodation: { code: id, name, photoUrl: `/photos/${id}.webp` },
    ...overrides,
  };
}

const NEXT = booking("falesia", "Suíte Falésia");
const TO_PAY = booking("enseada", "Villa Enseada", {
  status: "PENDENTE",
  checkIn: "2027-01-10",
  checkOut: "2027-01-14",
});
const UPCOMING = booking("praia", "Pavilhão da Praia", { checkIn: "2027-02-01", checkOut: "2027-02-05" });
const PAST = booking("rocha", "Casa da Rocha", { checkIn: "2026-11-02", checkOut: "2026-11-05" });
const CANCELLED = [
  booking("c1", "Suíte Falésia", { status: "CANCELADA" }),
  booking("c2", "Villa Enseada", { status: "CANCELADA" }),
];

function show(list: Booking[], next: Booking | null = null) {
  bookings.data = list;
  nextStay.value = next;
  return render(<MyBookingsMain />);
}

/* A frase da página (o aviso), não as regiões de status de cada pílula de cancelar. */
function pageStatus(): HTMLElement {
  const status = document.querySelector<HTMLElement>("main > [role='status']");
  if (!status) throw new Error("A região status da página não está no HTML.");
  return status;
}

function sectionTitles(): string[] {
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent ?? "");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
  auth.guest = { email: "ana@exemplo.com" };
  auth.status = "ready";
  panels.openAccountView.mockReset();
  panels.layer = null;
  Object.assign(bookings, {
    data: null,
    error: false,
    loading: false,
    hasMore: false,
    loadingMore: false,
    moreError: false,
  });
  bookings.retry.mockReset();
  bookings.loadMore.mockReset();
  bookings.cancelBooking.mockReset();
  bookings.checkStatus.mockReset();
  payments.request.mockReset();
  nextStay.value = null;
  nextStay.calls = [];
  screenMode.tv = false;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("MyBookingsMain estados", () => {
  it("sem conta, oferece Entrar pelo painel", () => {
    auth.guest = null;
    render(<MyBookingsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(panels.openAccountView).toHaveBeenCalledWith("signIn");
  });

  it("com erro, oferece tentar de novo", () => {
    bookings.error = true;
    render(<MyBookingsMain />);

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(bookings.retry).toHaveBeenCalledTimes(1);
  });

  it("sem reservas, mostra o postal vazio", () => {
    show([]);

    expect(screen.getByText("Você ainda não tem reservas.")).toBeTruthy();
  });

  it("a região status fica sempre no HTML", () => {
    show([NEXT], NEXT);

    expect(pageStatus()).toBeTruthy();
  });

  it("Carregar mais pede a próxima página e mostra o erro dela", () => {
    bookings.hasMore = true;
    bookings.moreError = true;
    show([NEXT, UPCOMING], NEXT);

    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(bookings.loadMore).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("alert").textContent).toBe(
      "Não foi possível carregar mais reservas. Tente de novo.",
    );
  });
});

describe("MyBookingsMain grupos", () => {
  it("a capa primeiro, depois A pagar, Próximas, Já passaram e a dobra", () => {
    show([NEXT, TO_PAY, UPCOMING, PAST, ...CANCELLED], NEXT);

    const titles = sectionTitles();
    expect(titles.slice(0, 4)).toEqual(["Suíte Falésia", "A pagar", "Próximas", "Já passaram"]);
    expect(titles[4]).toContain("2 canceladas");
  });

  it("a reserva da capa não se repete nos grupos", () => {
    show([NEXT, UPCOMING], NEXT);

    expect(screen.getAllByRole("heading", { name: "Suíte Falésia" })).toHaveLength(1);
  });

  it("um grupo vazio não tem título", () => {
    show([NEXT, UPCOMING], NEXT);

    expect(sectionTitles()).toEqual(["Suíte Falésia", "Próximas"]);
  });

  it("só canceladas: sem capa e sem seções, só a dobra", () => {
    show(CANCELLED);

    expect(sectionTitles()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "2 canceladas" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("a capa aparece mesmo quando ainda não está nas páginas carregadas", () => {
    show([UPCOMING], NEXT);

    expect(sectionTitles()).toEqual(["Suíte Falésia", "Próximas"]);
  });
});

describe("MyBookingsMain cancelamento", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["Date", "setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
  });

  /* Segura Enter na pílula da suíte até o fim e deixa a resposta da API chegar. */
  async function holdToCancel(name: string) {
    const pill = screen.getByRole("button", { name: new RegExp(`^Segure para cancelar: ${name}`) });
    fireEvent.keyDown(pill, { key: "Enter" });
    await act(async () => {
      vi.advanceTimersByTime(HOLD_MS);
    });
  }

  it("cada pílula diz de qual suíte é, e o reembolso só na confirmada", () => {
    show([NEXT, TO_PAY], NEXT);

    expect(screen.getByRole("button", { name: /^Segure para cancelar: Villa Enseada/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Segure para cancelar: Suíte Falésia/ })).toBeTruthy();
    expect(screen.getByText("Ainda não foi paga: não há valor a reembolsar.")).toBeTruthy();
    expect(screen.getByText("Cancelando até 17 de dezembro, às 15h, o valor total é reembolsado.")).toBeTruthy();
    expect(screen.getAllByText(/é reembolsado/)).toHaveLength(1);
  });

  it("cancelar a capa pede a próxima estadia de novo", async () => {
    const view = show([NEXT, UPCOMING], NEXT);
    bookings.cancelBooking.mockImplementation((): Promise<CancelBookingResult> => {
      const cancelled = { ...NEXT, status: "CANCELADA" as const };
      bookings.data = [cancelled, UPCOMING];
      return Promise.resolve({ ok: true, booking: cancelled });
    });

    await holdToCancel("Suíte Falésia");
    view.rerender(<MyBookingsMain />);

    expect(bookings.cancelBooking).toHaveBeenCalledTimes(1);
    expect(nextStay.calls.at(-1)).toEqual([true, 1]);
  });

  it("depois de cancelar, a página diz qual foi e leva o foco para a frase", async () => {
    const view = show([NEXT, UPCOMING], NEXT);
    bookings.cancelBooking.mockImplementation((): Promise<CancelBookingResult> => {
      const cancelled = { ...UPCOMING, status: "CANCELADA" as const };
      bookings.data = [NEXT, cancelled];
      return Promise.resolve({ ok: true, booking: cancelled });
    });

    await holdToCancel("Pavilhão da Praia");
    view.rerender(<MyBookingsMain />);

    const status = pageStatus();
    expect(status.textContent).toBe("Reserva cancelada: Pavilhão da Praia.");
    expect(document.activeElement).toBe(status);
    expect(screen.queryByRole("heading", { name: "Próximas" })).toBeNull();
  });

  it("a capa recusada (409) também pede a próxima estadia de novo", async () => {
    show([NEXT, UPCOMING], NEXT);
    bookings.cancelBooking.mockResolvedValue({ ok: false, status: 409, message: "A reserva já foi cancelada." });

    await holdToCancel("Suíte Falésia");

    expect(nextStay.calls.at(-1)).toEqual([true, 1]);
  });

  it("uma confirmada depois do prazo não oferece a pílula: diz quando ele terminou", () => {
    const late = booking("falesia", "Suíte Falésia", { checkIn: "2026-12-09", checkOut: "2026-12-12" });
    show([late], late);

    expect(screen.queryByRole("button", { name: /Segure para cancelar/ })).toBeNull();
    expect(screen.getByText("O prazo para cancelar terminou em 6 de dezembro, às 15h.")).toBeTruthy();
    expect(bookings.cancelBooking).not.toHaveBeenCalled();
  });

  it("o aviso do cancelamento não passa para outra conta", async () => {
    const view = show([NEXT, UPCOMING], NEXT);
    bookings.cancelBooking.mockImplementation((): Promise<CancelBookingResult> => {
      const cancelled = { ...UPCOMING, status: "CANCELADA" as const };
      bookings.data = [NEXT, cancelled];
      return Promise.resolve({ ok: true, booking: cancelled });
    });
    await holdToCancel("Pavilhão da Praia");
    view.rerender(<MyBookingsMain />);

    auth.guest = { email: "bia@exemplo.com" };
    bookings.data = [PAST];
    nextStay.value = null;
    view.rerender(<MyBookingsMain />);

    expect(pageStatus().textContent).toBe("");
    expect(nextStay.calls.at(-1)).toEqual([true, 0]);
  });
});

describe("MyBookingsMain PIX", () => {
  const PAYMENT = {
    link: "http://localhost:5173/pix?token=abc",
    qrCode: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
    total: 34800,
    expiresAt: "2026-12-07T12:30:00Z",
  };

  /* Abre o PIX da Villa Enseada (pendente) e aperta "Já paguei". */
  async function payAndCheck(): Promise<void> {
    payments.request.mockResolvedValue({ ok: true, payment: PAYMENT });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^Pagar com PIX: Villa Enseada/ }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Já paguei" }));
    });
  }

  it("só a pendente oferece pagar com PIX", () => {
    show([NEXT, TO_PAY, UPCOMING], NEXT);

    expect(screen.getAllByRole("button", { name: /^Pagar com PIX/ })).toHaveLength(1);
  });

  it("Já paguei, e a API diz confirmada: a página avisa, leva o foco e a capa pergunta de novo", async () => {
    show([NEXT, TO_PAY], NEXT);
    bookings.checkStatus.mockResolvedValue("CONFIRMADA");

    await payAndCheck();

    expect(bookings.checkStatus).toHaveBeenCalledWith("enseada");
    const notice = screen.getByText("Pagamento confirmado: Villa Enseada.");
    await waitFor(() => expect(document.activeElement).toBe(notice));
    expect(nextStay.calls.at(-1)).toEqual([true, 1]);
  });

  it("Já paguei, ainda pendente: a frase fica no bilhete", async () => {
    show([NEXT, TO_PAY], NEXT);
    bookings.checkStatus.mockResolvedValue("PENDENTE");

    await payAndCheck();

    expect(screen.getByText("Ainda não recebemos o pagamento. Confirme pelo link e tente de novo.")).toBeTruthy();
    expect(nextStay.calls.at(-1)).toEqual([true, 0]);
  });
});

describe("MyBookingsMain na TV", () => {
  it("troca a página pelos cartões-postais, sem Carregar mais", () => {
    screenMode.tv = true;
    show([NEXT, UPCOMING], NEXT);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Os seus cartões de Milos");
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });

  it("busca as páginas seguintes sozinha: na TV não há o botão", () => {
    screenMode.tv = true;
    bookings.hasMore = true;
    show([NEXT, UPCOMING], NEXT);

    expect(bookings.loadMore).toHaveBeenCalledTimes(1);
  });

  it("sem reservas, a TV mostra o mesmo postal vazio", () => {
    screenMode.tv = true;
    show([]);

    expect(screen.getByText("Você ainda não tem reservas.")).toBeTruthy();
  });
});
