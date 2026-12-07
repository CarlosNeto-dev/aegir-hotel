// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import CancelledList from "./CancelledList";

/* Uma reserva cancelada; o nome e as datas mudam por teste. */
function cancelled(id: string, name: string, checkIn: string, checkOut: string): Booking {
  return {
    id,
    status: "CANCELADA",
    checkIn,
    checkOut,
    guests: 2,
    nightlyRate: 8700,
    total: 69600,
    accommodation: { code: id, name, photoUrl: `/photos/${id}.webp` },
  };
}

const FALESIA = cancelled("a", "Suíte Falésia", "2026-12-16", "2026-12-24");
const RESIDENCIA = cancelled("b", "Residência Aegir", "2026-12-15", "2026-12-24");

afterEach(cleanup);

describe("CancelledList", () => {
  it("dobra as canceladas num botão com a contagem", () => {
    render(<CancelledList bookings={[FALESIA, RESIDENCIA]} />);

    const toggle = screen.getByRole("button", { name: "2 canceladas" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("abre e mostra uma linha por cancelada", () => {
    render(<CancelledList bookings={[FALESIA, RESIDENCIA]} />);

    fireEvent.click(screen.getByRole("button", { name: "2 canceladas" }));

    expect(screen.getByRole("button", { name: "2 canceladas" }).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Suíte Falésia")).toBeTruthy();
    expect(screen.getByText("16 → 24 dez · 2 hóspedes · R$ 69.600")).toBeTruthy();
    expect(screen.getByText("Residência Aegir")).toBeTruthy();
  });

  it("uma só fica no singular", () => {
    render(<CancelledList bookings={[FALESIA]} />);

    expect(screen.getByRole("button", { name: "1 cancelada" })).toBeTruthy();
  });

  it("sem canceladas não desenha nada", () => {
    const { container } = render(<CancelledList bookings={[]} />);

    expect(container.innerHTML).toBe("");
  });

  it("o botão controla a lista pelo id", () => {
    render(<CancelledList bookings={[FALESIA]} />);

    const toggle = screen.getByRole("button", { name: "1 cancelada" });
    const list = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(list?.tagName).toBe("UL");
  });
});
