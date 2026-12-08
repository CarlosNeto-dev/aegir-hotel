// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DatePopover from "./DatePopover";

const STAY = { checkIn: null, checkOut: null, guests: 2 };

function renderCalendar() {
  const onClose = vi.fn();
  render(<DatePopover field="checkIn" stay={STAY} today="2026-12-06" onPick={vi.fn()} onClose={onClose} />);
  return { dialog: screen.getByRole("dialog"), onClose };
}

afterEach(() => {
  cleanup();
});

describe("DatePopover", () => {
  it("diz no alto qual ponta está sendo escolhida", () => {
    const view = render(<DatePopover field="checkIn" stay={STAY} today="2026-12-06" onPick={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Escolha a chegada")).toBeTruthy();

    view.rerender(<DatePopover field="checkOut" stay={STAY} today="2026-12-06" onPick={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Escolha a saída")).toBeTruthy();
  });

  it("Esc fecha devolvendo o foco ao campo", () => {
    const { dialog, onClose } = renderCalendar();

    fireEvent.keyDown(dialog, { key: "Escape" });

    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("o Voltar do controle (Samsung 10009) fecha só o calendário, sem chegar à página", () => {
    const { dialog, onClose } = renderCalendar();
    const page = vi.fn();
    document.addEventListener("keydown", page);

    fireEvent.keyDown(dialog, { key: "Unidentified", keyCode: 10009 });
    document.removeEventListener("keydown", page);

    expect(onClose).toHaveBeenCalledWith(true);
    expect(page).not.toHaveBeenCalled();
  });

  it("o Voltar do navegador da TV (BrowserBack) também fecha", () => {
    const { dialog, onClose } = renderCalendar();

    fireEvent.keyDown(dialog, { key: "BrowserBack" });

    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("as setas do mês não fecham o calendário, mesmo onde o clique não dá foco ao botão (Safari)", () => {
    const { onClose } = renderCalendar();
    const next = screen.getByRole("button", { name: "Próximo mês" });

    expect(fireEvent.mouseDown(next)).toBe(false);
    expect(document.activeElement).toBe(next);
    fireEvent.click(next);

    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText(/janeiro/i)).toBeTruthy();
  });

  it("o foco que sai para fora fecha, sem devolver o foco", () => {
    const { dialog, onClose } = renderCalendar();

    fireEvent.blur(dialog.querySelector("[tabindex=\"0\"]") as HTMLElement, { relatedTarget: document.body });

    expect(onClose).toHaveBeenCalledWith(false);
  });

  it("os dias entre a chegada e a saída dizem que estão na estadia", () => {
    render(
      <DatePopover
        field="checkOut"
        stay={{ checkIn: "2026-12-10", checkOut: "2026-12-13", guests: 2 }}
        today="2026-12-06"
        onPick={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const label = (day: string) => document.querySelector(`[data-day="${day}"]`)?.getAttribute("aria-label") ?? "";

    expect(label("2026-12-11")).toMatch(/, na estadia$/);
    expect(label("2026-12-12")).toMatch(/, na estadia$/);
    expect(label("2026-12-10")).not.toMatch(/na estadia/);
    expect(label("2026-12-14")).not.toMatch(/na estadia/);
  });
});
