// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { Stay } from "@/app/acomodacoes/[codigo]/booking-utils/booking-state";
import TvBookingPanel from "./TvBookingPanel";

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

const noDates: Stay = { checkIn: null, checkOut: null, guests: 2 };
const threeNights: Stay = { checkIn: "2027-07-09", checkOut: "2027-07-12", guests: 2 };

/* O painel com a estadia num estado de verdade, como na página. */
function LivePanel({ start = noDates }: { start?: Stay }) {
  const [stay, setStay] = useState<Stay>(start);
  return (
    <TvBookingPanel
      suite={cliff}
      suites={[cliff]}
      stay={stay}
      onSuite={() => {}}
      onStay={setStay}
      tab={<div data-tab="">aba</div>}
    />
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-07-01T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("TvBookingPanel", () => {
  it("tem as linhas na ordem: suíte, chegada, saída e hóspedes", () => {
    render(<LivePanel />);

    expect(screen.getByRole("heading", { name: "Sua reserva" })).toBeTruthy();
    const rows = Array.from(document.querySelectorAll("[data-tv-row]")).map(
      (row) => row.querySelector("[data-row-label]")?.textContent,
    );
    expect(rows).toEqual(["Suíte", "Chegada", "Saída", "Hóspedes"]);
    expect(screen.getByRole("button", { name: /Suíte Falésia/ })).toBeTruthy();
  });

  it("sem datas, pede as datas e não mostra preço", () => {
    render(<LivePanel />);

    expect(screen.getByText("Escolha as datas para ver o total.")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/R\$/);
  });

  it("com a estadia valendo, o lugar do aviso vira a aba de reserva", () => {
    render(<LivePanel start={threeNights} />);

    expect(screen.queryByText("Escolha as datas para ver o total.")).toBeNull();
    expect(document.querySelector("[data-tab]")).not.toBeNull();
  });

  it("um calendário só: escolhida a chegada, ele segue aberto para a saída", () => {
    render(<LivePanel />);

    fireEvent.click(screen.getByRole("button", { name: /Chegada/ }));
    const calendar = screen.getByRole("dialog");
    fireEvent.click(document.querySelector('[data-day="2027-07-09"]') as HTMLElement);

    expect(screen.getByRole("dialog")).toBe(calendar);
    fireEvent.click(document.querySelector('[data-day="2027-07-12"]') as HTMLElement);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: /Saída/ }).textContent).toMatch(/12/);
  });
});
