// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PanelProvider from "@/app/_shared/panels/PanelProvider/PanelProvider";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import DetailsPanel from "./DetailsPanel";

/* O ThemeToggle lê o matchMedia, que o jsdom não tem. */
const fakeMatchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });

const pool = withDetails({
  id: "2",
  code: "suite-falesia-piscina",
  name: "Suíte Falésia com Piscina",
  description: "",
  capacity: 2,
  nightlyRate: 12400,
  photoUrl: "/photos/suite-cliff-pool.webp",
  amenities: [],
} as unknown as AccommodationType);

function renderPanel() {
  return render(
    <PanelProvider>
      <DetailsPanel suite={pool} />
      <p>Fora</p>
    </PanelProvider>,
  );
}

function toggle(): HTMLElement {
  return screen.getByRole("button", { name: "Detalhes" });
}

function panel(): HTMLElement {
  const id = toggle().getAttribute("aria-controls");
  const node = id ? document.getElementById(id) : null;
  if (!node) throw new Error("o botão não aponta para o painel");
  return node;
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(cleanup);

describe("DetailsPanel", () => {
  it("começa fechado: o painel existe, mas é inert", () => {
    renderPanel();

    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(panel().hasAttribute("inert")).toBe(true);
  });

  it("abre com as três abas e, no pé, o Tema e os Ajustes de sempre", () => {
    renderPanel();
    fireEvent.click(toggle());

    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(panel().hasAttribute("inert")).toBe(false);
    const inside = within(panel());
    expect(inside.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["A suíte", "O que tem", "Percurso"]);
    expect(inside.getByRole("button", { name: /Tema/ })).toBeTruthy();
    expect(inside.getByRole("button", { name: "Ajustes" })).toBeTruthy();
  });

  it("não repete a sinopse", () => {
    renderPanel();

    expect(panel().textContent).not.toMatch(/Mais espaço e um terraço quase do tamanho do quarto/);
  });

  it("Esc fecha e devolve o foco ao botão", () => {
    renderPanel();
    fireEvent.click(toggle());
    const tab = within(panel()).getAllByRole("tab")[0];
    tab.focus();

    fireEvent.keyDown(tab, { key: "Escape" });

    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle());
  });

  it("um toque fora fecha; um toque dentro não", () => {
    renderPanel();
    fireEvent.click(toggle());

    fireEvent.pointerDown(within(panel()).getAllByRole("tab")[1]);
    expect(toggle().getAttribute("aria-expanded")).toBe("true");

    fireEvent.pointerDown(screen.getByText("Fora"));
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });

  it("com um diálogo aberto por cima (os Ajustes), Esc e toques lá dentro são dele", () => {
    render(
      <PanelProvider>
        <DetailsPanel suite={pool} />
        <div role="dialog" aria-modal="true">
          <button type="button">Dentro do diálogo</button>
        </div>
      </PanelProvider>,
    );
    fireEvent.click(toggle());
    const inDialog = screen.getByRole("button", { name: "Dentro do diálogo" });
    inDialog.focus();

    fireEvent.keyDown(inDialog, { key: "Escape" });
    fireEvent.pointerDown(inDialog);

    expect(toggle().getAttribute("aria-expanded")).toBe("true");
  });

  it("o botão fecha de novo", () => {
    renderPanel();
    fireEvent.click(toggle());
    fireEvent.click(toggle());

    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });
});
