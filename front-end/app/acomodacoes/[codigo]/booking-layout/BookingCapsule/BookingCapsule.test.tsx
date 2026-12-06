// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import BookingCapsule from "./BookingCapsule";

/* jsdom não tem matchMedia, e o GSAP o lê ao ser importado: o falso entra antes do import e de novo a cada teste. */
const fakeMatchMedia = vi.hoisted(() => {
  const fake = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
  globalThis.matchMedia = fake as unknown as typeof matchMedia;
  return fake;
});

const cliff: SuiteView = {
  id: "1",
  code: "suite-falesia",
  name: "Suíte Falésia",
  description: "",
  capacity: 2,
  nightlyRate: 8700,
  photoUrl: "/photos/suite-cliff.webp",
  amenities: [],
  details: null,
  photos: [{ src: "/photos/suite-cliff.webp", room: "", caption: "" }],
};

const noDates = { checkIn: null, checkOut: null, guests: 2 };
const threeNights = { checkIn: "2027-07-09", checkOut: "2027-07-12", guests: 2 };

function renderCapsule(stay: typeof noDates | typeof threeNights) {
  return render(
    <BookingCapsule suite={cliff} suites={[cliff]} stay={stay} onSuite={() => {}} onStay={() => {}} />,
  );
}

beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
});

afterEach(cleanup);

describe("BookingCapsule", () => {
  it("sem datas, nenhum preço aparece, nem na barra do celular", () => {
    const { container } = renderCapsule(noDates);

    expect(container.textContent).not.toMatch(/R\$|por noite/);
    expect(screen.getByText("Escolha as datas")).toBeTruthy();
  });

  it("com a estadia, a barra do celular mostra noites e total", () => {
    renderCapsule(threeNights);

    expect(screen.getByText("3 noites · R$ 26.100")).toBeTruthy();
  });

  it("o total não mora mais na cápsula: ele vai para a aba", () => {
    const { container } = renderCapsule(threeNights);

    expect(container.textContent).not.toMatch(/Total estimado/);
    expect(screen.getAllByText(/R\$/)).toHaveLength(1);
  });
});
