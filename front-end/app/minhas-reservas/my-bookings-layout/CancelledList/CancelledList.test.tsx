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
    const region = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(region?.querySelector("ul")).toBeTruthy();
  });

  it("até 3 canceladas, todas aparecem e não há botão de ver as outras", () => {
    render(<CancelledList bookings={many(3)} />);

    expect(names()).toEqual(["Reserva 1", "Reserva 2", "Reserva 3"]);
    expect(screen.queryByRole("button", { name: /^Ver a/ })).toBeNull();
  });

  it("com mais de 3, as 3 primeiras (as mais recentes, na ordem da API) vêm abertas e as outras dobradas", () => {
    render(<CancelledList bookings={many(9)} />);

    const more = screen.getByRole("button", { name: "Ver as outras 6" });
    expect(more.getAttribute("aria-expanded")).toBe("false");
    const recent = screen.getAllByRole("list")[0];
    expect(Array.from(recent.querySelectorAll("li p:first-of-type"), (node) => node.textContent)).toEqual([
      "Reserva 1",
      "Reserva 2",
      "Reserva 3",
    ]);
    const rest = document.getElementById(more.getAttribute("aria-controls") ?? "");
    expect(rest?.closest("[data-more-open]")).toBeNull();
    expect(Array.from(rest?.querySelectorAll("li p:first-of-type") ?? [], (node) => node.textContent)).toEqual([
      "Reserva 4",
      "Reserva 5",
      "Reserva 6",
      "Reserva 7",
      "Reserva 8",
      "Reserva 9",
    ]);
  });

  it("ver as outras abre o resto, e o mesmo botão volta a mostrar só as 3", () => {
    render(<CancelledList bookings={many(5)} />);

    const more = screen.getByRole("button", { name: "Ver as outras 2" });
    fireEvent.click(more);

    expect(more.getAttribute("aria-expanded")).toBe("true");
    expect(more.textContent).toBe("Mostrar só as 3 recentes");
    const rest = document.getElementById(more.getAttribute("aria-controls") ?? "");
    expect(rest?.closest("[data-more-open]")).toBeTruthy();
    expect(document.activeElement === more || document.activeElement === document.body).toBe(true);

    fireEvent.click(more);
    expect(more.getAttribute("aria-expanded")).toBe("false");
    expect(more.textContent).toBe("Ver as outras 2");
  });

  it("uma só a mais fica no singular", () => {
    render(<CancelledList bookings={many(4)} />);

    expect(screen.getByRole("button", { name: "Ver a outra" })).toBeTruthy();
  });
});

/* n canceladas, da mais recente (Reserva 1) para a mais antiga. */
function many(n: number): Booking[] {
  return Array.from({ length: n }, (_, index) =>
    cancelled(`r${index + 1}`, `Reserva ${index + 1}`, "2026-12-16", "2026-12-24"),
  );
}

/* Os nomes visíveis na lista, em ordem. */
function names(): string[] {
  return Array.from(document.querySelectorAll("li p:first-of-type"), (node) => node.textContent ?? "");
}
