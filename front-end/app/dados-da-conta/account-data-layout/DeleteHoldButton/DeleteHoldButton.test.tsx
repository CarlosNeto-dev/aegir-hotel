// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS, deleteHoldReducer } from "../delete-hold";
import DeleteHoldButton from "./DeleteHoldButton";

/* A pílula com o reducer de verdade, como o cartão 04 usa. */
function Harness({ tv = false, canStart = () => true, onFilled = () => {} }) {
  const [state, dispatch] = useReducer(deleteHoldReducer, "idle");
  return <DeleteHoldButton state={state} dispatch={dispatch} tv={tv} canStart={canStart} onFilled={onFilled} />;
}

function pill() {
  return screen.getByRole("button");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("DeleteHoldButton", () => {
  it("diz que não tem volta e como excluir; na TV, com o OK", () => {
    render(<Harness />);
    expect(pill().textContent).toContain("Sem volta");
    expect(pill().textContent).toContain("Segure para excluir");
    cleanup();

    render(<Harness tv />);
    expect(pill().textContent).toContain("Segure OK para excluir");
  });

  it("explica o gesto ao leitor de tela, com a alternativa do teclado", () => {
    render(<Harness />);
    const hint = document.getElementById(pill().getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Segure o botão, ou Enter ou Espaço, por 2 segundos. Soltar antes não exclui.");
  });

  it("segurar Enter o tempo todo pede a exclusão uma vez, e o anúncio acompanha", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: "Enter" });
    expect(screen.getByRole("status").textContent).toBe("Segurando… Solte para desistir.");

    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });
    fireEvent.keyDown(pill(), { key: "Enter", repeat: true });

    expect(onFilled).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Excluindo a conta…");
    expect(pill().getAttribute("data-state")).toBe("sending");
  });

  it("soltar antes do fim não exclui", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: " " });
    act(() => {
      vi.advanceTimersByTime(HOLD_MS / 2);
    });
    fireEvent.keyUp(pill(), { key: " " });
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("sem poder começar (senha vazia), segurar não faz nada", () => {
    const onFilled = vi.fn();
    render(<Harness canStart={() => false} onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: "Enter" });
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
  });
});
