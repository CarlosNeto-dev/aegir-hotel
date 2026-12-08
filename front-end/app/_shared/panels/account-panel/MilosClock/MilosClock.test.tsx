// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MilosClock from "./MilosClock";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("MilosClock", () => {
  it("mostra a hora de Milos, o dia e até quando há luz", () => {
    vi.setSystemTime(new Date("2026-12-07T12:12:00Z"));
    render(<MilosClock active />);

    screen.getByText("Milos agora");
    screen.getByText("14:12");
    screen.getByText("Segunda, 7 dez");
    screen.getByText(/^luz até 1[67]:\d\d$/);
    screen.getByText("00h");
    screen.getByText("24h");
  });

  it("o leitor de tela ouve uma frase só", () => {
    vi.setSystemTime(new Date("2026-12-07T12:12:00Z"));
    render(<MilosClock active />);

    screen.getByText(/^Em Milos são 14:12\. O sol se põe às \d\d:\d\d\.$/);
    expect(screen.getByText("14:12").closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("à noite diz quando o sol nasce", () => {
    vi.setSystemTime(new Date("2026-12-07T19:40:00Z"));
    render(<MilosClock active />);

    screen.getByText("21:40");
    screen.getByText(/^o sol nasce às 07:\d\d$/);
    screen.getByText(/^Em Milos são 21:40\. O sol nasce às 07:\d\d\.$/);
  });

  it("anda um minuto por vez", () => {
    vi.setSystemTime(new Date("2026-12-07T12:12:00Z"));
    render(<MilosClock active />);

    act(() => vi.advanceTimersByTime(60_000));

    screen.getByText("14:13");
  });

  it("na virada da meia-noite muda o dia", () => {
    vi.setSystemTime(new Date("2026-12-07T21:59:30Z"));
    render(<MilosClock active />);
    screen.getByText("Segunda, 7 dez");

    act(() => vi.advanceTimersByTime(60_000));

    screen.getByText("Terça, 8 dez");
    screen.getByText("00:00");
  });

  it("no verão o pôr do sol fica perto do fim e o 24h sai, para não encostar", () => {
    vi.setSystemTime(new Date("2026-06-21T09:00:00Z"));
    render(<MilosClock active />);

    screen.getByText(/^20:\d\d$/);
    expect(screen.queryByText("24h")).toBeNull();
    screen.getByText("00h");
  });

  it("depois de o computador dormir, acerta a hora logo ao acordar", () => {
    vi.setSystemTime(new Date("2026-12-07T12:12:00Z"));
    render(<MilosClock active />);

    // O relógio do sistema anda 90 s sem nenhum timer rodar (a tampa fechada).
    vi.setSystemTime(new Date("2026-12-07T12:13:30Z"));
    act(() => vi.advanceTimersByTime(1_000));

    screen.getByText("14:13");
  });

  it("com o painel fechado o relógio para", () => {
    vi.setSystemTime(new Date("2026-12-07T12:12:00Z"));
    render(<MilosClock active={false} />);

    act(() => vi.advanceTimersByTime(120_000));

    screen.getByText("14:12");
  });
});
