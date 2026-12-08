// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DataCard from "./DataCard";

/* Um formulário de mentira com estado próprio: mostra se o cartão o recria ao abrir. */
function Draft() {
  const [text, setText] = useState("");
  return <input aria-label="Rascunho" value={text} onChange={(event) => setText(event.currentTarget.value)} />;
}

/* A página em miniatura: guarda o "aberto" como a AccountDataMain. */
function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <ul>
      <DataCard
        number="01"
        label="Nome"
        titleId="titulo"
        subject="o nome"
        value="Ana Lima"
        open={open}
        hidden={false}
        status=""
        onToggle={() => setOpen((now) => !now)}
      >
        <Draft />
      </DataCard>
    </ul>
  );
}

/*
 * O jsdom não lê o CSS: aqui o corpo do cartão "tem" a transição do
 * fechamento (a linha 0fr e a visibility atrasada), como no navegador com
 * movimento.
 */
function withCloseTransition() {
  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    if (element instanceof HTMLElement && element.hasAttribute("data-card-body")) {
      return { transitionDuration: "0.45s, 0.3s, 0s", transitionDelay: "0s, 0s, 0.45s" } as CSSStyleDeclaration;
    }
    return real(element, pseudo);
  });
}

function body() {
  return document.querySelector("[data-card-body]") as HTMLElement;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("DataCard", () => {
  it("aberto, o botão se chama só Fechar e o valor sai da leitura", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));

    const toggle = screen.getByRole("button", { name: "Fechar" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Ana Lima").closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("textbox", { name: "Rascunho" })).toBeTruthy();
  });

  it("sem transição (menos movimento), fechar tira o formulário na hora", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(screen.queryByLabelText("Rascunho")).toBeNull();
    expect(screen.getByText("Ana Lima").closest("[aria-hidden='true']")).toBeNull();
  });

  it("com transição, o formulário fecha animado: fica fora do Tab e da leitura e sai no fim", () => {
    withCloseTransition();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(screen.getByLabelText("Rascunho")).toBeTruthy();
    expect(body().hasAttribute("inert")).toBe(true);
    expect(body().getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("textbox", { name: "Rascunho" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Alterar o nome" }));

    fireEvent.transitionEnd(body());
    expect(screen.queryByLabelText("Rascunho")).toBeNull();
  });

  it("sem o transitionend (TV que não anima), sai pelo tempo da transição", () => {
    vi.useFakeTimers();
    withCloseTransition();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByLabelText("Rascunho")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.queryByLabelText("Rascunho")).toBeNull();
  });

  it("reabrir no meio do fechamento traz um formulário novo: o que não foi salvo some", () => {
    withCloseTransition();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    fireEvent.change(screen.getByLabelText("Rascunho"), { target: { value: "Outro" } });
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));

    expect((screen.getByRole("textbox", { name: "Rascunho" }) as HTMLInputElement).value).toBe("");
    expect(body().hasAttribute("inert")).toBe(false);
  });

  /*
   * O fechamento solta um transitionend por propriedade (linha, opacidade,
   * visibility): os que chegam com o formulário já fora não mudam nada. Na
   * TV, OK reabria o cartão e o quadro seguinte (o data-expanded) tirava o
   * formulário de novo: o foco caía no body.
   */
  it("reabrir depois de um fechamento completo mantém o formulário depois do quadro seguinte", async () => {
    withCloseTransition();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    fireEvent.transitionEnd(body());
    fireEvent.transitionEnd(body());
    fireEvent.transitionEnd(body());
    expect(screen.queryByLabelText("Rascunho")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Alterar o nome" }));
    await act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

    expect(body().hasAttribute("data-expanded")).toBe(true);
    expect(screen.getByRole("textbox", { name: "Rascunho" })).toBeTruthy();
  });

  it("um cartão de ação diz a própria ação (Excluir) e marca o tom de erro", () => {
    render(
      <ul>
        <DataCard
          number="04"
          label="Excluir conta"
          titleId="titulo-04"
          subject="a conta"
          action="Excluir"
          tone="danger"
          value="Sem volta"
          open={false}
          hidden={false}
          status=""
          onToggle={() => {}}
        >
          <Draft />
        </DataCard>
      </ul>,
    );

    expect(screen.getByRole("button", { name: "Excluir a conta" })).toBeTruthy();
    expect(screen.getByRole("listitem").getAttribute("data-tone")).toBe("danger");
  });
});
