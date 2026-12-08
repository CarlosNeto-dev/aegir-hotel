// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import SuiteChooser from "./SuiteChooser";

function suite(code: string, name: string, src: string): SuiteView {
  return {
    id: code,
    code,
    name,
    description: "",
    capacity: 2,
    nightlyRate: 8700,
    photoUrl: src,
    amenities: [],
    details: null,
    photos: [{ src, room: "", caption: "" }],
  };
}

const suites = [
  suite("suite-falesia", "Suíte Falésia", "/photos/cliff.webp"),
  suite("villa-enseada", "Villa Enseada", "/photos/cove.webp"),
];

function renderChooser(onPick = vi.fn(), onClose = vi.fn()) {
  const view = render(<SuiteChooser suites={suites} current="suite-falesia" onPick={onPick} onClose={onClose} />);
  return { ...view, onPick, onClose, list: screen.getByRole("listbox") };
}

afterEach(cleanup);

describe("SuiteChooser", () => {
  it("cada opção é descrita pelos fatos (área, hóspedes), que a prévia só mostra", () => {
    renderChooser();
    const options = screen.getAllByRole("option");

    for (const option of options) {
      const facts = document.getElementById(option.getAttribute("aria-describedby") ?? "");
      expect(facts?.textContent).toBe("Até 2");
    }
  });

  it("não mostra preço em nenhuma opção", () => {
    const { container } = renderChooser();

    expect(container.textContent).not.toMatch(/R\$|por noite/);
  });

  it("a prévia mostra a suíte ativa e muda com as setas", () => {
    const { container, list } = renderChooser();
    const preview = () => container.querySelector<HTMLImageElement>("[data-preview] img");

    expect(preview()?.getAttribute("src")).toBe("/photos/cliff.webp");
    fireEvent.keyDown(list, { key: "ArrowDown" });
    expect(preview()?.getAttribute("src")).toBe("/photos/cove.webp");
  });

  it("cada opção traz a miniatura da sua foto, para os cards do celular", () => {
    renderChooser();
    const thumbs = screen.getAllByRole("option").map((option) => option.querySelector("img"));

    expect(thumbs.map((img) => img?.getAttribute("src"))).toEqual([
      "/photos/thumbs/cliff.webp",
      "/photos/thumbs/cove.webp",
    ]);
    expect(thumbs.every((img) => img?.getAttribute("alt") === "")).toBe(true);
    expect(thumbs.every((img) => img?.getAttribute("loading") === "lazy")).toBe(true);
  });

  it("a prévia fica fora da árvore de acessibilidade, a lista já diz tudo", () => {
    const { container } = renderChooser();

    expect(container.querySelector("[data-preview]")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("Enter escolhe a ativa e Esc fecha devolvendo o foco", () => {
    const { list, onPick, onClose } = renderChooser();

    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(onPick).toHaveBeenCalledWith("villa-enseada");

    fireEvent.keyDown(list, { key: "Escape" });
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("o Voltar do controle (LG 461) fecha só a lista, sem chegar à página", () => {
    const { list, onClose } = renderChooser();
    const page = vi.fn();
    document.addEventListener("keydown", page);

    fireEvent.keyDown(list, { key: "Unidentified", keyCode: 461 });
    document.removeEventListener("keydown", page);

    expect(onClose).toHaveBeenCalledWith(true);
    expect(page).not.toHaveBeenCalled();
  });
});
