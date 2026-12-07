// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { BookingView } from "../../booking-utils/booking-view";

const device = vi.hoisted(() => ({ narrow: false }));

function stub(name: string) {
  return {
    default: (view: BookingView) => (
      <div data-testid={name}>{JSON.stringify({ photo: view.photo, stay: view.stay })}</div>
    ),
  };
}

vi.mock("../BookingDesktop/BookingDesktop", () => stub("desktop"));
vi.mock("../../booking-mobile/BookingMobile/BookingMobile", () => stub("mobile"));

import BookingScreen, { MOBILE_QUERY } from "./BookingScreen";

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
    matches: query === MOBILE_QUERY && device.narrow,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  device.narrow = false;
});

describe("BookingScreen", () => {
  it("abaixo de 880 px mostra a do celular", () => {
    device.narrow = true;
    render(<BookingScreen {...view} />);

    expect(screen.getByTestId("mobile")).toBeTruthy();
    expect(screen.queryByTestId("desktop")).toBeNull();
  });

  it("no resto mostra a do computador", () => {
    render(<BookingScreen {...view} />);

    expect(screen.getByTestId("desktop")).toBeTruthy();
  });

  it("a árvore escolhida recebe a mesma estadia e a mesma foto", () => {
    device.narrow = true;
    render(<BookingScreen {...view} />);

    expect(JSON.parse(screen.getByTestId("mobile").textContent ?? "")).toEqual({ photo: 2, stay: view.stay });
  });
});
