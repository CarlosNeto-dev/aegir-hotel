// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useReducer } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOLD_MS, dangerHoldReducer } from "../danger-hold";
import DangerHoldButton, { type DangerHoldLabels } from "./DangerHoldButton";

/* Palavras de teste: quem usa a pílula traz as suas (excluir, cancelar). */
const LABELS: DangerHoldLabels = {
  verb: "apagar",
  keeps: "Soltar antes não apaga.",
  sending: "Apagando…",
  failed: "Não apagado",
  doneTop: "Pronto",
  done: "Apagado",
  spokenSending: "Apagando o item…",
  spokenDone: "Item apagado.",
};

type HarnessProps = {
  tv?: boolean;
  canStart?: () => boolean;
  onFilled?: () => void;
  context?: string;
  describedBy?: string;
};

/* A pílula com o reducer de verdade, como o cartão 04 e o bilhete usam. */
function Harness({ tv = false, canStart, onFilled = () => {}, context, describedBy }: HarnessProps) {
  const [state, dispatch] = useReducer(dangerHoldReducer, "idle");
  return (
    <DangerHoldButton
      state={state}
      dispatch={dispatch}
      tv={tv}
      labels={LABELS}
      canStart={canStart}
      onFilled={onFilled}
      context={context}
      describedBy={describedBy}
    />
  );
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

describe("DangerHoldButton", () => {
  it("diz que não tem volta e como fazer; na TV, com o OK", () => {
    render(<Harness />);
    expect(pill().textContent).toContain("Sem volta");
    expect(pill().textContent).toContain("Segure para apagar");
    cleanup();

    render(<Harness tv />);
    expect(pill().textContent).toContain("Segure OK para apagar");
  });

  it("explica o gesto ao leitor de tela, com a alternativa do teclado", () => {
    render(<Harness />);
    const hint = document.getElementById(pill().getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Segure o botão, ou Enter ou Espaço, por 2 segundos. Soltar antes não apaga.");
  });

  it("com várias pílulas na página, o nome diz de qual coisa se trata", () => {
    render(<Harness context="Suíte Falésia" />);
    expect(pill().getAttribute("aria-label")).toBe("Segure para apagar: Suíte Falésia");
  });

  it("junta outra explicação à do gesto", () => {
    render(
      <>
        <p id="prazo">Até amanhã.</p>
        <Harness describedBy="prazo" />
      </>,
    );
    const ids = pill().getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe("prazo");
  });

  it("segurar Enter o tempo todo envia uma vez, e o anúncio acompanha", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: "Enter" });
    expect(screen.getByRole("status").textContent).toBe("Segurando… Solte para desistir.");

    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });
    fireEvent.keyDown(pill(), { key: "Enter", repeat: true });

    expect(onFilled).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status").textContent).toBe("Apagando o item…");
    expect(pill().getAttribute("data-state")).toBe("sending");
    expect(pill().getAttribute("aria-disabled")).toBe("true");
  });

  it("soltar antes do fim não envia", () => {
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

  it("perder o foco no meio solta, sem enviar", () => {
    const onFilled = vi.fn();
    render(<Harness onFilled={onFilled} />);

    fireEvent.keyDown(pill(), { key: "Enter" });
    fireEvent.blur(pill());
    act(() => {
      vi.advanceTimersByTime(HOLD_MS);
    });

    expect(onFilled).not.toHaveBeenCalled();
    expect(pill().getAttribute("data-state")).toBe("idle");
  });

  it("sem poder começar, segurar não faz nada", () => {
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
