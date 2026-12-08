// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Sem cortina montada (como no jsdom): a troca de página segue direto pelo router. */
vi.mock("@/app/_shared/lib/section-nav", () => ({ curtainTo: () => false, followWithCurtain: () => undefined }));
/* A cortina entre páginas não é o assunto aqui: o CurtainLink vira um <a> comum. */
vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, replace: _replace, ...rest }: { href: string; label?: string; replace?: boolean } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";

vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => true }));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => ({ guest: { name: "Ana" }, status: "ready" }),
}));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ layer: null, openAccountView: () => {} }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/app/acomodacoes/[codigo]/booking-layout/BookingStage/BookingStage", () => ({
  default: () => <div data-stage="" />,
}));
vi.mock("@/app/acomodacoes/[codigo]/booking-layout/SuiteDrawers/SuiteDrawers", () => ({
  default: () => <div data-drawers="" />,
}));

import TvBooking from "./TvBooking";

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

const threeNights = { checkIn: "2027-07-09", checkOut: "2027-07-12", guests: 2 };

function renderBooking() {
  return render(
    <TvBooking
      suite={cliff}
      suites={[cliff]}
      stay={threeNights}
      photo={0}
      onPhoto={() => {}}
      onSuite={() => {}}
      onStay={() => {}}
    />,
  );
}

beforeEach(() => {
  // jsdom não tem matchMedia; aqui ninguém pede menos movimento.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-07-01T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TvBooking", () => {
  it("o resumo da estadia mora no pé do painel, e a pílula fica fora dele", () => {
    renderBooking();

    const panel = screen.getByRole("region", { name: "Sua reserva" });
    const pill = screen.getByRole("button", { name: /Segure OK para reservar/ });

    expect(within(panel).getByText("3 noites · 2 hóspedes")).toBeTruthy();
    expect(panel.contains(pill)).toBe(false);
  });
});
