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

function makeBooking(id: string, status: BookingStatus): Booking {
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
      name: "Suíte Falésia",
      photoUrl: "/photos/suite-cliff.webp",
    },
  };
}

function renderBookings(statuses: BookingStatus[]) {
  bookings.data = statuses.map((status, index) =>
    makeBooking(`booking-${index}`, status),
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

describe("MyBookingsMain cancellation", () => {
  it("shows cancellation only for pending and confirmed bookings", () => {
    renderBookings([
      "PENDENTE",
      "CONFIRMADA",
      "CANCELADA",
      "CHECK_IN_REALIZADO",
      "CHECK_OUT_REALIZADO",
    ]);

    expect(
      screen.getAllByRole("button", { name: "Cancelar reserva" }),
    ).toHaveLength(2);
  });

  it("closes confirmation with Voltar without calling the API", async () => {
    renderBookings(["PENDENTE"]);
    const cancelButton = screen.getByRole("button", { name: "Cancelar reserva" });
    fireEvent.click(cancelButton);

    const prompt = screen.getByText(
      "Cancelar esta reserva? O cancelamento não gera reembolso.",
    );
    expect(prompt).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(prompt));

    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));

    expect(
      screen.queryByText(
        "Cancelar esta reserva? O cancelamento não gera reembolso.",
      ),
    ).toBeNull();
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Cancelar reserva" }),
      ),
    );
    expect(bookings.cancelBooking).not.toHaveBeenCalled();
  });

  it("disables card buttons while cancelling and displays the API detail", async () => {
    let resolveCancellation!: (result: CancelBookingResult) => void;
    bookings.cancelBooking.mockReturnValue(
      new Promise<CancelBookingResult>((resolve) => {
        resolveCancellation = resolve;
      }),
    );
    renderBookings(["CONFIRMADA"]);

    fireEvent.click(screen.getByRole("button", { name: "Cancelar reserva" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelamento" }),
    );

    expect(
      (screen.getByRole("button", { name: "Cancelando…" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Voltar" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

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
        screen.getByRole("button", { name: "Cancelar reserva" }),
      ),
    );
    expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0");
  });

  it("moves focus to the cancelled status after a successful cancellation", async () => {
    bookings.cancelBooking.mockResolvedValue({
      ok: true,
      booking: makeBooking("booking-0", "CANCELADA"),
    });
    const { rerender } = renderBookings(["PENDENTE"]);

    fireEvent.click(screen.getByRole("button", { name: "Cancelar reserva" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelamento" }),
    );

    await waitFor(() =>
      expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0"),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Confirmar cancelamento" }),
      ).toBeNull(),
    );

    bookings.data = [makeBooking("booking-0", "CANCELADA")];
    rerender(<MyBookingsMain />);
    const status = await screen.findByText("Cancelada");
    await waitFor(() => expect(document.activeElement).toBe(status));
    expect(
      screen.queryByRole("button", { name: "Cancelar reserva" }),
    ).toBeNull();
    expect(
      screen.queryByText(
        "Cancelar esta reserva? O cancelamento não gera reembolso.",
      ),
    ).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(bookings.cancelBooking).toHaveBeenCalledWith("booking-0");
  });
});
