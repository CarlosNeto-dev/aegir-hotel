// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking } from "@/app/_shared/lib/api/endpoints/bookings";
import NextStayCover from "./NextStayCover";

/* Uma confirmada; cada teste troca só o nome. */
function booking(id: string, name: string): Booking {
  return {
    id,
    status: "CONFIRMADA",
    checkIn: "2026-12-18",
    checkOut: "2026-12-24",
    guests: 2,
    nightlyRate: 8700,
    total: 52200,
    accommodation: { code: id, name, photoUrl: `/photos/${id}.webp` },
  };
}

const A = booking("a", "Suíte Falésia");
const B = booking("b", "Villa Enseada");

function cover(): HTMLElement | null {
  return document.querySelector("[data-next-cover]");
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-07T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("NextStayCover", () => {
  it("abre um quadro depois de entrar", () => {
    render(<NextStayCover booking={A} onCancel={vi.fn()} onCancelled={vi.fn()} />);
    expect(cover()?.hasAttribute("data-open")).toBe(false);

    act(() => vi.advanceTimersToNextFrame());

    expect(cover()?.hasAttribute("data-open")).toBe(true);
  });

  it("sem estadia, fecha antes de sair", () => {
    const view = render(<NextStayCover booking={A} onCancel={vi.fn()} onCancelled={vi.fn()} />);
    act(() => vi.advanceTimersToNextFrame());

    view.rerender(<NextStayCover booking={null} onCancel={vi.fn()} onCancelled={vi.fn()} />);
    expect(cover()?.hasAttribute("data-open")).toBe(false);
    expect(screen.getByText("Suíte Falésia")).toBeTruthy();

    act(() => vi.advanceTimersByTime(700));
    expect(cover()).toBeNull();
  });

  it("outra estadia: a antiga fecha e só então a nova abre", () => {
    const view = render(<NextStayCover booking={A} onCancel={vi.fn()} onCancelled={vi.fn()} />);
    act(() => vi.advanceTimersToNextFrame());

    view.rerender(<NextStayCover booking={B} onCancel={vi.fn()} onCancelled={vi.fn()} />);
    expect(screen.getByText("Suíte Falésia")).toBeTruthy();
    expect(screen.queryByText("Villa Enseada")).toBeNull();

    act(() => vi.advanceTimersByTime(700));
    expect(screen.getByText("Villa Enseada")).toBeTruthy();
    act(() => vi.advanceTimersToNextFrame());
    expect(cover()?.hasAttribute("data-open")).toBe(true);
  });
});
