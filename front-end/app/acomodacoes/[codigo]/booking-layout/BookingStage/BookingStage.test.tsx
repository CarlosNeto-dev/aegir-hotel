// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import BookingStage from "./BookingStage";

const photos = [
  { src: "/photos/cliff.webp", room: "Quarto", caption: "O quarto sobre a falésia" },
  { src: "/photos/cliff-bath.webp", room: "Banho", caption: "O banho" },
];

const cliff = {
  id: "1",
  code: "suite-falesia",
  name: "Suíte Falésia",
  description: "",
  capacity: 2,
  nightlyRate: 8700,
  photoUrl: photos[0].src,
  amenities: [],
  details: { kicker: "Terraços altos" },
  photos,
} as unknown as SuiteView;

afterEach(cleanup);

describe("BookingStage", () => {
  it("o nome é o h1 e o kicker não aparece", () => {
    const { container } = render(<BookingStage suite={cliff} index={0} onIndex={() => {}} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Suíte Falésia");
    expect(container.textContent).not.toMatch(/Terraços altos/i);
  });

  it("a seta da direita pede a próxima foto; na última, volta à primeira", () => {
    const onIndex = vi.fn();
    const { rerender } = render(<BookingStage suite={cliff} index={0} onIndex={onIndex} />);

    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(onIndex).toHaveBeenLastCalledWith(1);

    rerender(<BookingStage suite={cliff} index={1} onIndex={onIndex} />);
    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));
    expect(onIndex).toHaveBeenLastCalledWith(0);

    fireEvent.click(screen.getByRole("button", { name: "Foto anterior" }));
    expect(onIndex).toHaveBeenLastCalledWith(0);
  });

  it("o contador diz a foto e o total, e é anunciado", () => {
    render(<BookingStage suite={cliff} index={0} onIndex={() => {}} />);
    const count = screen.getByText("1 / 2");

    expect(count.getAttribute("aria-live")).toBe("polite");
  });

  it("a foto com versão HD oferece as duas larguras, para a tela inteira", () => {
    const hd = { ...cliff, photos: [{ src: "/photos/suite-cliff.webp", room: "Quarto", caption: "O quarto" }] };
    render(<BookingStage suite={hd} index={0} onIndex={() => {}} />);
    const photo = screen.getByAltText("O quarto");

    expect(photo.getAttribute("srcset")).toBe(
      "/photos/suite-cliff.webp 1536w, /photos-hd/suite-cliff.webp 3840w",
    );
    expect(photo.getAttribute("sizes")).toBe("100vw");
  });

  it("a foto sem versão HD fica só com o src", () => {
    render(<BookingStage suite={cliff} index={0} onIndex={() => {}} />);

    expect(screen.getByAltText("O quarto sobre a falésia").hasAttribute("srcset")).toBe(false);
  });

  it("a foto da vez tem a legenda como texto alternativo", () => {
    render(<BookingStage suite={cliff} index={1} onIndex={() => {}} />);

    expect(screen.getByAltText("O banho")).toBeTruthy();
  });

  it("com uma foto só, não há setas", () => {
    render(<BookingStage suite={{ ...cliff, photos: [photos[0]] }} index={0} onIndex={() => {}} />);

    expect(screen.queryByRole("button", { name: "Próxima foto" })).toBeNull();
  });
});
