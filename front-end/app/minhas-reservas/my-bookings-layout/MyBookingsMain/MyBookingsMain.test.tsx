// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  Booking,
  BookingStatus,
  CancelBookingResult,
} from "@/app/_shared/lib/api/endpoints/bookings";
import { CANCEL_HOURS } from "@/app/_shared/lib/data/hotel-info";

const { auth, panels, bookings } = vi.hoisted(() => ({
  auth: {
    guest: { email: "ana@exemplo.com" } as { email: string } | null,
    status: "ready" as "ready" | "loading",
  },
  panels: { openAccountView: vi.fn() },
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
  },
}));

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

import MyBookingsMain from "./MyBookingsMain";

const BOOKING_CONTEXT =
  "Suíte Falésia, check-in 20/12/2026, check-out 24/12/2026";
const CANCEL_BUTTON_NAME = `Cancelar reserva: ${BOOKING_CONTEXT}`;
const CONFIRM_BUTTON_NAME = `Confirmar cancelamento: ${BOOKING_CONTEXT}`;
const CANCELING_BUTTON_NAME = `Cancelando…: ${BOOKING_CONTEXT}`;
const CONFIRMATION_PENDING = "Cancelar a reserva: Suíte Falésia?";
const CONFIRMATION_CONFIRMED =
  `Cancelar a reserva: Suíte Falésia? Até ${CANCEL_HOURS} horas antes do check-in, o valor total é reembolsado.`;

function makeBooking(
  id: string,
  status: BookingStatus,
  accommodationName = "Suíte Falésia",
): Booking {
  return {
    id,
    status,
    checkIn: "2026-12-20",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 34800,
    accommodation: {
      code: "suite-falesia",
      name: accommodationName,
      photoUrl: "/photos/suite-cliff.webp",
    },
  };
}

function renderBookings(
  statuses: BookingStatus[],
  accommodationName = "Suíte Falésia",
) {
  bookings.data = statuses.map((status, index) =>
    makeBooking(`booking-${index}`, status, accommodationName),
  );
  return render(<MyBookingsMain />);
}

beforeEach(() => {
  auth.guest = { email: "ana@exemplo.com" };
  auth.status = "ready";
  panels.openAccountView.mockReset();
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
});

afterEach(() => {
  cleanup();
});

describe("MyBookingsMain booking statuses", () => {
  it("shows the labels for every status supported by the API", () => {
    renderBookings(["PENDENTE", "CONFIRMADA", "CANCELADA"]);

    expect(screen.getByText("Pendente")).toBeTruthy();
    expect(screen.getByText("Confirmada")).toBeTruthy();
    expect(screen.getByText("Cancelada")).toBeTruthy();
  });
});

describe("MyBookingsMain cancellation", () => {
  it("shows cancellation only for pending and confirmed bookings", () => {
    renderBookings([
      "PENDENTE",
      "CONFIRMADA",
      "CANCELADA",
    ]);

    expect(screen.getAllByRole("button", { name: CANCEL_BUTTON_NAME })).toHaveLength(
      2,
    );
  });

  it("does not mention a refund when confirming a pending booking", () => {
    renderBookings(["PENDENTE"]);

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));

    expect(screen.getByText(CONFIRMATION_PENDING)).toBeTruthy();
    expect(screen.queryByText(/reembols/i)).toBeNull();
  });

  it("uses the accommodation name in both confirmation prompts", () => {
    renderBookings(["PENDENTE", "CONFIRMADA"], "Pavilhão da Praia");
    const cancelButtons = screen.getAllByRole("button", {
      name: /^Cancelar reserva: Pavilhão da Praia/,
    });

    fireEvent.click(cancelButtons[0]);
    expect(
      screen.getByText("Cancelar a reserva: Pavilhão da Praia?"),
    ).toBeTruthy();

    fireEvent.click(cancelButtons[1]);
    expect(
      screen.getByText(
        `Cancelar a reserva: Pavilhão da Praia? Até ${CANCEL_HOURS} horas antes do check-in, o valor total é reembolsado.`,
      ),
    ).toBeTruthy();
  });

  it("closes confirmation with Voltar without calling the API", async () => {
    renderBookings(["PENDENTE"]);
    const cancelButton = screen.getByRole("button", {
      name: CANCEL_BUTTON_NAME,
    });
    fireEvent.click(cancelButton);

    const prompt = screen.getByText(CONFIRMATION_PENDING);
    const confirmButton = screen.getByRole("button", {
      name: CONFIRM_BUTTON_NAME,
    });
    expect(confirmButton.getAttribute("aria-describedby")).toBe(prompt.id);
    expect(
      screen.getByRole("button", { name: "Voltar" }).getAttribute("aria-describedby"),
    ).toBe(prompt.id);
    expect(prompt).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(prompt));

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(
      screen.queryByText(CONFIRMATION_PENDING),
    ).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: CANCEL_BUTTON_NAME }),
      ),
    );
    expect(bookings.cancelBooking).not.toHaveBeenCalled();
  });

  it("explains the refund deadline when confirming a confirmed booking", () => {
    renderBookings(["CONFIRMADA"]);

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));

    expect(screen.getByText(CONFIRMATION_CONFIRMED)).toBeTruthy();
    expect(screen.queryByText(CONFIRMATION_PENDING)).toBeNull();
  });

  it("keeps focus and blocks repeated actions while cancelling", async () => {
    let resolveCancellation!: (result: CancelBookingResult) => void;
    bookings.cancelBooking.mockReturnValue(
      new Promise<CancelBookingResult>((resolve) => {
        resolveCancellation = resolve;
      }),
    );
    renderBookings(["CONFIRMADA"]);

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));
    const confirmButton = screen.getByRole("button", {
      name: CONFIRM_BUTTON_NAME,
    });
    confirmButton.focus();
    fireEvent.click(confirmButton);

    const cancelingButton = screen.getByRole("button", {
      name: CANCELING_BUTTON_NAME,
    });
    expect(cancelingButton.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(cancelingButton);
    expect(
      screen.getByRole("button", { name: "Voltar" }).getAttribute("aria-disabled"),
    ).toBe("true");
    fireEvent.click(cancelingButton);
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(bookings.cancelBooking).toHaveBeenCalledTimes(1);
    expect(screen.getByText(CONFIRMATION_CONFIRMED)).toBeTruthy();

    await act(async () => {
      resolveCancellation({
        ok: false,
        message: "Prazo de cancelamento encerrado. Fale com a recepção.",
      });
    });

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(
      "Prazo de cancelamento encerrado. Fale com a recepção.",
    );
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: CANCEL_BUTTON_NAME }),
      ),
    );
    expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0");
  });

  it("moves focus to the cancelled status after a successful cancellation", async () => {
    const cancelled = makeBooking("booking-0", "CANCELADA");
    let updateBookingsView = () => {};
    bookings.cancelBooking.mockImplementation(() => {
      bookings.data = [cancelled];
      updateBookingsView();
      return Promise.resolve({ ok: true, booking: cancelled });
    });
    const view = renderBookings(["PENDENTE"]);
    updateBookingsView = () => view.rerender(<MyBookingsMain />);

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_BUTTON_NAME }));

    await waitFor(() =>
      expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0"),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: CONFIRM_BUTTON_NAME }),
      ).toBeNull(),
    );

    const status = await screen.findByText("Cancelada");
    await waitFor(() => expect(document.activeElement).toBe(status));
    expect(
      screen.queryByRole("button", { name: CANCEL_BUTTON_NAME }),
    ).toBeNull();
    expect(
      screen.queryByText(CONFIRMATION_PENDING),
    ).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0");
  });

  it("clears pending focus refs when a success response does not update the card", async () => {
    bookings.cancelBooking.mockResolvedValue({
      ok: true,
      booking: makeBooking("booking-0", "CANCELADA"),
    });
    renderBookings(["PENDENTE"]);

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));
    fireEvent.click(screen.getByRole("button", { name: CONFIRM_BUTTON_NAME }));

    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: CANCEL_BUTTON_NAME }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: CANCEL_BUTTON_NAME }));
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByText(CONFIRMATION_PENDING),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: CANCEL_BUTTON_NAME }),
      ),
    );
  });
});
