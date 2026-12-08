// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS, holdReducer } from "@/app/_shared/hold/hold-machine";
import HoldButton from "./HoldButton";

type HarnessProps = {
  canStart?: () => boolean;
  onFilled?: () => void;
  onDone?: () => void;
  accept?: boolean;
};

/* A pílula com o reducer de verdade; accept faz a "API" aceitar na hora. */
function Harness({ canStart = () => true, onFilled = () => {}, onDone, accept = false }: HarnessProps) {
  const [state, dispatch] = useReducer(holdReducer, "idle");
  return (
    <HoldButton
      state={state}
      dispatch={dispatch}
      rest={{ top: "Segure para reservar", big: "R$ 100" }}
      full={{ top: "Reservando a suíte", big: "Um instante…" }}
      icon="›"
      canStart={canStart}
      onFilled={() => {
        onFilled();
        if (accept) dispatch("accepted");
      }}
      onDone={onDone}
    />
  );
}

function pill() {
  return screen.getByRole("button");
}

function wait(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("HoldButton: os gestos de segurar", () => {
  it("o dedo cancelado no meio (pointercancel) não envia e volta ao repouso", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.pointerDown(pill(), { pointerId: 1 });
    wait(600);
    fireEvent.pointerCancel(pill(), { pointerId: 1 });
    wait(HOLD_MS.book);

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
  });

  it("perder o foco no meio solta, sem enviar", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: "Enter" });
    wait(600);
    fireEvent.blur(pill());
    wait(HOLD_MS.book);

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
  });

  it("soltar em 600 ms e apertar de novo continua de onde parou, e envia uma vez", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.pointerDown(pill(), { pointerId: 1 });
    wait(600);
    fireEvent.pointerUp(pill(), { pointerId: 1 });
    fireEvent.pointerDown(pill(), { pointerId: 1 });

    wait(HOLD_MS.book / 2 - 1);
    expect(onFilled).not.toHaveBeenCalled();

    wait(1);
    expect(onFilled).toHaveBeenCalledTimes(1);

    fireEvent.pointerDown(pill(), { pointerId: 1 });
    wait(HOLD_MS.book);
    expect(onFilled).toHaveBeenCalledTimes(1);
  });

  it("um toque rápido balança o círculo (data-nudge) e não envia", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.pointerDown(pill(), { pointerId: 1 });
    wait(50);
    fireEvent.pointerUp(pill(), { pointerId: 1 });
    wait(HOLD_MS.book);

    expect(pill().hasAttribute("data-nudge")).toBe(true);
    expect(onFilled).not.toHaveBeenCalled();
  });

  it("o botão do meio ou o direito do mouse não seguram", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.pointerDown(pill(), { pointerId: 1, button: 2 });
    wait(HOLD_MS.book);

    expect(pill().getAttribute("data-state")).toBe("idle");
    expect(onFilled).not.toHaveBeenCalled();
  });
});

/* Leitor de tela, voz e acionadores mandam só o clique, sem apertar antes. */
describe("HoldButton sem segurar", () => {
  it("um clique sem aperto pede confirmação, na pílula, no nome e no anúncio", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.click(pill());

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().hasAttribute("data-confirm")).toBe(true);
    expect(pill().textContent).toContain("Toque de novo");
    // O nome começa pelo texto visível, para o controle por voz achar o botão pelo que vê.
    expect(pill().textContent).toContain("Confirme");
    expect(pill().getAttribute("aria-label")).toBe("Confirme. Toque de novo para reservar");
    expect(screen.getByRole("status").textContent).toBe("Toque de novo em até 5 segundos para reservar.");
  });

  it("o segundo clique envia, uma vez só", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.click(pill());
    fireEvent.click(pill());
    fireEvent.click(pill());

    expect(onFilled).toHaveBeenCalledTimes(1);
    expect(pill().getAttribute("data-state")).toBe("sending");
    expect(pill().hasAttribute("data-confirm")).toBe(false);
  });

  it("sem o segundo clique em 5 s, volta ao repouso", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.click(pill());
    wait(5000);

    expect(pill().hasAttribute("data-confirm")).toBe(false);
    expect(pill().textContent).toContain("Segure para reservar");
    expect(pill().hasAttribute("aria-label")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("");

    fireEvent.click(pill());
    expect(onFilled).not.toHaveBeenCalled();
  });

  it("segurar de verdade ainda envia, e o clique que fecha o gesto não pede confirmação", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.pointerDown(pill(), { pointerId: 1 });
    wait(HOLD_MS.book);
    fireEvent.pointerUp(pill(), { pointerId: 1 });
    fireEvent.click(pill());

    expect(onFilled).toHaveBeenCalledTimes(1);
    expect(pill().hasAttribute("data-confirm")).toBe(false);
  });

  it("sem poder começar (sem login), o clique não pede confirmação", () => {
    const onFilled = vi.fn();
    const canStart = vi.fn(() => false);
    render(<Harness canStart={canStart} onFilled={onFilled} />);

    fireEvent.click(pill());

    expect(canStart).toHaveBeenCalled();
    expect(pill().hasAttribute("data-confirm")).toBe(false);
    expect(onFilled).not.toHaveBeenCalled();
  });

  it("aceita, um clique sem aperto também abre o caminho", () => {
    const onDone = vi.fn();
    render(<Harness accept onDone={onDone} />);

    fireEvent.click(pill());
    fireEvent.click(pill());
    expect(pill().getAttribute("data-state")).toBe("done");
    expect(onDone).not.toHaveBeenCalled();

    wait(1000);
    fireEvent.click(pill());
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
