// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { BookingView } from "@/app/_shared/booking/booking-utils/booking-view";

const device = vi.hoisted(() => ({ narrow: false, band: false, textSize: "normal" }));

function stub(name: string) {
  return {
    default: (view: BookingView) => (
      <div data-testid={name}>{JSON.stringify({ photo: view.photo, stay: view.stay })}</div>
    ),
  };
}

vi.mock("@/app/_shared/panels/settings-panel/SettingsProvider/useOptionalSettings", () => ({
  useOptionalSettings: () => ({ settings: { textSize: device.textSize } }),
}));
vi.mock("@/app/acomodacoes/[codigo]/booking-layout/BookingDesktop/BookingDesktop", () => stub("desktop"));
vi.mock("@/app/acomodacoes/[codigo]/booking-mobile/BookingMobile/BookingMobile", () => stub("mobile"));

import { LARGE_TEXT_BAND_QUERY, PHONE_QUERY } from "@/app/_shared/lib/device/header-cut";
import BookingScreen from "./BookingScreen";

const view: BookingView = {
  suite: { code: "suite-falesia", name: "Suíte Falésia" } as SuiteView,
  suites: [],
  stay: { checkIn: "2027-05-10", checkOut: "2027-05-13", guests: 2 },
  photo: 2,
  onPhoto: () => {},
  onSuite: () => {},
  onStay: () => {},
  tab: null,
};

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: (query === PHONE_QUERY && device.narrow) || (query === LARGE_TEXT_BAND_QUERY && device.band),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  Object.assign(device, { narrow: false, band: false, textSize: "normal" });
});

describe("BookingScreen", () => {
  it("abaixo de 880 px mostra a do celular", () => {
    device.narrow = true;
    render(<BookingScreen {...view} />);

    screen.getByTestId("mobile");
    expect(screen.queryByTestId("desktop")).toBeNull();
  });

  it("no resto mostra a do computador", () => {
    render(<BookingScreen {...view} />);

    screen.getByTestId("desktop");
  });

  it("de 880 a 1023 px com texto Grande ou Maior, mostra a do celular junto com o header", () => {
    Object.assign(device, { band: true, textSize: "large" });
    render(<BookingScreen {...view} />);
    screen.getByTestId("mobile");
    cleanup();

    Object.assign(device, { band: true, textSize: "larger" });
    render(<BookingScreen {...view} />);
    screen.getByTestId("mobile");
  });

  it("de 880 a 1023 px com texto normal, a do computador", () => {
    Object.assign(device, { band: true, textSize: "normal" });
    render(<BookingScreen {...view} />);
    screen.getByTestId("desktop");
  });

  it("a árvore escolhida recebe a mesma estadia e a mesma foto", () => {
    device.narrow = true;
    render(<BookingScreen {...view} />);

    expect(JSON.parse(screen.getByTestId("mobile").textContent ?? "")).toEqual({ photo: 2, stay: view.stay });
  });
});
