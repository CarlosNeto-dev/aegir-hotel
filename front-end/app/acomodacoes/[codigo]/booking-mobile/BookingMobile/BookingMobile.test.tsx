// @vitest-environment jsdom
import { cleanup, fireEvent, render as baseRender, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PanelProvider from "@/app/_shared/panels/PanelProvider/PanelProvider";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";
import { withDetails } from "@/app/_shared/lib/data/suite-details";
import type { BookingView } from "../../booking-utils/booking-view";
import BookingMobile from "./BookingMobile";

/* jsdom não tem matchMedia, e o GSAP o lê ao ser importado: o falso entra antes do import e de novo a cada teste. */
const fakeMatchMedia = vi.hoisted(() => {
  const fake = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  globalThis.matchMedia = fake as unknown as typeof matchMedia;
  return fake;
});

const type = {
  id: "2",
  code: "suite-falesia-piscina",
  name: "Suíte Falésia com Piscina",
  description: "",
  capacity: 2,
  nightlyRate: 12400,
  photoUrl: "/photos/suite-cliff-pool.webp",
  amenities: [],
} as unknown as AccommodationType;

const pool = withDetails(type);
const bare = withDetails({ ...type, id: "9", code: "sem-detalhes", name: "Quarto Simples", capacity: 3 });

function view(suite = pool): BookingView {
  return {
    suite,
    suites: [pool, bare],
    stay: { checkIn: null, checkOut: null, guests: 2 },
    photo: 0,
    onPhoto: () => {},
    onSuite: () => {},
    onStay: () => {},
    tab: null,
  };
}

/* Os Ajustes do painel Detalhes falam com o PanelProvider. */
const render = (ui: ReactElement) => baseRender(ui, { wrapper: PanelProvider });

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(cleanup);

describe("BookingMobile", () => {
  it("o nome é o único h1 da página", () => {
    render(<BookingMobile {...view()} />);

    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([
      "Suíte Falésia com Piscina",
    ]);
  });

  it("uma tela só: sem sinopse, sem kicker e sem pílulas (os fatos moram nas abas)", () => {
    const { container } = render(<BookingMobile {...view()} />);

    expect(container.textContent).not.toMatch(/Mais espaço e um terraço quase do tamanho do quarto/);
    expect(screen.queryByText("Terraços do meio")).toBeNull();
    expect(screen.queryByRole("list", { name: "Resumo da suíte" })).toBeNull();
  });

  it("as abas moram no painel do botão Detalhes, na capa", () => {
    render(<BookingMobile {...view()} />);
    const toggle = screen.getByRole("button", { name: "Detalhes" });
    const panel = document.getElementById(toggle.getAttribute("aria-controls") ?? "");

    expect(panel && within(panel).getAllByRole("tab")).toHaveLength(3);
  });

  it("uma foto só: sem miniaturas", () => {
    render(<BookingMobile {...view(bare)} />);

    expect(screen.queryByRole("list", { name: "Fotos da suíte" })).toBeNull();
  });

  it("na capa, as setas andam uma foto", () => {
    const onPhoto = vi.fn();
    render(<BookingMobile {...view()} onPhoto={onPhoto} />);

    fireEvent.click(screen.getByRole("button", { name: "Próxima foto" }));

    expect(onPhoto).toHaveBeenCalledWith(1);
  });

  it("na capa, as miniaturas pulam direto para a foto", () => {
    const onPhoto = vi.fn();
    render(<BookingMobile {...view()} onPhoto={onPhoto} />);

    const thumbs = within(screen.getByRole("list", { name: "Fotos da suíte" })).getAllByRole("button");
    fireEvent.click(thumbs[2]);

    expect(onPhoto).toHaveBeenCalledWith(2);
  });

  it("trocar de suíte volta à primeira aba", () => {
    const { rerender } = render(<BookingMobile {...view()} />);
    fireEvent.click(screen.getByRole("tab", { name: "Percurso" }));
    rerender(<BookingMobile {...view(bare)} />);

    expect(screen.getByRole("tab", { name: "A suíte" }).getAttribute("aria-selected")).toBe("true");
  });

  it("a página do celular se marca para o CSS do Tema e dos Ajustes", () => {
    const { container } = render(<BookingMobile {...view()} />);

    expect(container.querySelector("[data-booking-mobile]")).toBeTruthy();
  });
});
