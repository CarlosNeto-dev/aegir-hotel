// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SuiteThumbs from "./SuiteThumbs";

const photos = [
  { src: "/photos/suite-cliff-pool.webp", room: "piscina", caption: "O terraço ao pôr do sol." },
  { src: "/photos/suite-cliff-pool-interior.webp", room: "quarto", caption: "A cama king." },
  { src: "/photos/suite-bathroom.webp", room: "banho", caption: "A banheira." },
];

afterEach(cleanup);

describe("SuiteThumbs", () => {
  it("um botão por foto, com a posição e o cômodo no nome", () => {
    render(<SuiteThumbs photos={photos} index={0} onIndex={() => {}} />);

    expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual([
      "Foto 1 de 3: piscina",
      "Foto 2 de 3: quarto",
      "Foto 3 de 3: banho",
    ]);
  });

  it("sem o cômodo (a foto só da API), o nome fica só com a posição", () => {
    render(<SuiteThumbs photos={[{ ...photos[0], room: "" }, photos[1]]} index={0} onIndex={() => {}} />);

    expect(screen.getAllByRole("button")[0].getAttribute("aria-label")).toBe("Foto 1 de 2");
  });

  it("a foto que está na tela é a marcada", () => {
    render(<SuiteThumbs photos={photos} index={1} onIndex={() => {}} />);

    expect(screen.getAllByRole("button").map((button) => button.getAttribute("aria-current"))).toEqual([null, "true", null]);
  });

  it("tocar numa miniatura mostra aquela foto", () => {
    const onIndex = vi.fn();
    render(<SuiteThumbs photos={photos} index={0} onIndex={onIndex} />);

    fireEvent.click(screen.getByRole("button", { name: "Foto 3 de 3: banho" }));

    expect(onIndex).toHaveBeenCalledWith(2);
  });

  it("as miniaturas usam a versão pequena de cada foto", () => {
    const { container } = render(<SuiteThumbs photos={photos} index={0} onIndex={() => {}} />);

    expect(container.querySelectorAll("img")[2].getAttribute("src")).toBe("/photos/thumbs/suite-bathroom.webp");
  });

  it("com uma foto só, não há o que escolher", () => {
    const { container } = render(<SuiteThumbs photos={photos.slice(0, 1)} index={0} onIndex={() => {}} />);

    expect(container.innerHTML).toBe("");
  });
});
