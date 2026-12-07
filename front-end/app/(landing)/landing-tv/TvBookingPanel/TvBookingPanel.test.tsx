// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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

/* O pé do painel, como o TvBooking o recebe. */
let foot: HTMLDivElement | null = null;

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
      footRef={(node) => {
        foot = node;
      }}
    />
  );
}

const row = (name: RegExp) => screen.getByRole("button", { name });

/* A sanfona termina de fechar (no navegador, o fim da transição da altura). */
function finishClosing() {
  fireEvent.transitionEnd(document.querySelector("[data-accordion]") as HTMLElement);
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

    expect(row(/Saída/).getAttribute("aria-expanded")).toBe("false");
    expect(row(/Saída/).textContent).toMatch(/12/);
    finishClosing();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Chegada e Saída moram numa caixa, e o calendário abre embaixo delas", () => {
    render(<LivePanel />);

    fireEvent.click(row(/Chegada/));
    const box = screen.getByRole("dialog").closest("[data-dates]");

    expect(box).not.toBeNull();
    expect(box?.contains(row(/Chegada/))).toBe(true);
    expect(box?.contains(row(/Saída/))).toBe(true);
    expect(row(/Saída/).compareDocumentPosition(screen.getByRole("dialog")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("de Chegada para Saída o calendário continua o mesmo", () => {
    render(<LivePanel />);

    fireEvent.click(row(/Chegada/));
    const calendar = screen.getByRole("dialog");
    fireEvent.click(document.querySelector('[data-day="2027-07-09"]') as HTMLElement);

    expect(row(/Saída/).getAttribute("aria-expanded")).toBe("true");
    expect(row(/Chegada/).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("dialog")).toBe(calendar);
  });

  it("com o calendário aberto, o pé se esconde", () => {
    render(<LivePanel start={threeNights} />);
    expect(foot?.hidden).toBe(false);

    fireEvent.click(row(/Chegada/));
    expect(foot?.hidden).toBe(true);

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(foot?.hidden).toBe(false);
  });

  it("o que ganha o foco (linha ou dia) rola para ficar à vista", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<LivePanel />);

    fireEvent.click(row(/Chegada/));

    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "nearest" }));
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it("clicar na linha da data aberta fecha a sanfona, e ela não volta", async () => {
    render(<LivePanel />);
    fireEvent.click(row(/Chegada/));
    (document.querySelector('[role="dialog"] td[tabindex="0"]') as HTMLElement).focus();

    // A ordem do navegador: o mousedown leva o foco para o botão (se ninguém
    // o impedir); o React desenha; só depois, em outra tarefa, chega o click.
    await act(async () => {
      if (fireEvent.mouseDown(row(/Chegada/))) row(/Chegada/).focus();
    });
    await act(async () => {
      fireEvent.click(row(/Chegada/));
    });

    expect(row(/Chegada/).getAttribute("aria-expanded")).toBe("false");
  });

  it("as linhas fora de uso ficam compactas", () => {
    render(<LivePanel />);
    const panel = screen.getByRole("region", { name: "Sua reserva" });
    expect(panel.hasAttribute("data-compact")).toBe(false);

    fireEvent.click(row(/Chegada/));

    expect(panel.hasAttribute("data-compact")).toBe(true);
  });
});
