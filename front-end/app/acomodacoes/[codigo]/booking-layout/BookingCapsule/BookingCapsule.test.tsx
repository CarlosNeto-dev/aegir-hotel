// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";
import type { Stay } from "../../booking-utils/booking-state";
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

/* A cápsula com a estadia num estado de verdade, como na página. */
function LiveCapsule({ start = noDates }: { start?: Stay }) {
  const [stay, setStay] = useState<Stay>(start);
  return <BookingCapsule suite={cliff} suites={[cliff]} stay={stay} onSuite={() => {}} onStay={setStay} />;
}

function day(date: string): HTMLElement {
  const cell = document.querySelector<HTMLElement>(`[data-day="${date}"]`);
  if (!cell) throw new Error(`sem o dia ${date} na grade`);
  return cell;
}

/*
 * Todos os testes rodam num dia fixo: as datas de exemplo (julho de 2027)
 * precisam estar dentro da janela de reserva (até 365 dias de hoje) em
 * qualquer dia em que a suíte rodar.
 */
beforeEach(() => {
  vi.stubGlobal("matchMedia", fakeMatchMedia);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-07-01T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  // O jsdom não tem scrollIntoView: os testes que o usam põem um falso.
  delete (Element.prototype as Partial<Element>).scrollIntoView;
});

describe("BookingCapsule", () => {
  it("sem datas, nenhum preço aparece, nem na barra do celular", () => {
    const { container } = renderCapsule(noDates);

    expect(container.textContent).not.toMatch(/R\$|por noite/);
    expect(screen.getByText("Escolha as datas")).toBeTruthy();
  });

  it("no celular, a barra diz 'Sua estadia' e não repete o nome da suíte", () => {
    renderCapsule(noDates);
    const bar = screen.getByText("Sua estadia").closest("p");

    expect(bar?.textContent).not.toMatch(/Suíte Falésia/);
    expect(bar?.textContent).toMatch(/Escolha as datas/);
  });

  it("com a estadia, a barra do celular mostra noites e total", () => {
    renderCapsule(threeNights);

    expect(screen.getByText("3 noites · R$ 26.100")).toBeTruthy();
  });

  it("no celular, a reserva aberta é um dialog que leva a aba junto (o segurar fica ao alcance)", () => {
    render(
      <BookingCapsule
        suite={cliff}
        suites={[cliff]}
        stay={threeNights}
        onSuite={() => {}}
        onStay={() => {}}
        tab={<button type="button">Segure para reservar</button>}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    const dialog = screen.getByRole("dialog", { name: "Sua reserva" });

    expect(dialog.contains(screen.getByRole("button", { name: "Segure para reservar" }))).toBe(true);
    expect(dialog.contains(screen.getByRole("button", { name: "Fechar" }))).toBe(true);
  });

  it("na folha do celular, o calendário que abre embaixo da borda é trazido à vista", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderCapsule(noDates);
    fireEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    fireEvent.click(screen.getByRole("button", { name: /Datas/ }));

    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "nearest" }));
  });

  it("no computador (sem a folha), abrir o calendário não rola nada", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderCapsule(noDates);
    fireEvent.click(screen.getByRole("button", { name: /Datas/ }));

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("chegada e saída são um campo só, Datas, que diz as duas pontas", () => {
    renderCapsule(threeNights);

    expect(screen.queryByRole("button", { name: /Chegada|Saída/ })).toBeNull();
    const dates = screen.getByRole("button", { name: "Datas: 9 jul 2027 a 12 jul 2027" });
    expect(dates.textContent).toMatch(/9 jul → 12 jul 2027/);
  });

  describe("um só calendário para a chegada e a saída", () => {
    it("escolhida a chegada, o mesmo calendário continua aberto, agora na saída", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      const calendar = screen.getByRole("dialog", { name: "Escolher a chegada" });

      fireEvent.click(day("2027-07-09"));

      expect(screen.getByRole("dialog", { name: "Escolher a saída" })).toBe(calendar);
      expect(screen.getByRole("button", { name: /Datas/ }).getAttribute("aria-expanded")).toBe("true");
    });

    it("o Tab do calendário passa a morar no dia escolhido, não fica em hoje", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      fireEvent.click(day("2027-07-09"));

      expect(day("2027-07-09").tabIndex).toBe(0);
      expect(day("2027-07-01").tabIndex).toBe(-1);
    });

    it("o segundo clique marca a saída e fecha o calendário", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      fireEvent.click(day("2027-07-09"));
      fireEvent.click(day("2027-07-12"));

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByRole("button", { name: /Datas/ }).textContent).toMatch(/9 jul → 12 jul 2027/);
    });

    it("reaberto com as datas, começa pela chegada e segue para a saída", () => {
      render(<LiveCapsule start={threeNights} />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      expect(screen.getByRole("dialog", { name: "Escolher a chegada" })).toBeTruthy();

      fireEvent.click(day("2027-07-10"));

      expect(screen.getByRole("dialog", { name: "Escolher a saída" })).toBeTruthy();
    });

    it("com o mouse num dia depois da chegada, o intervalo aparece antes do clique", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      fireEvent.click(day("2027-07-09"));
      fireEvent.mouseEnter(day("2027-07-12"));

      expect(day("2027-07-10").dataset.range).toBe("between");
      expect(day("2027-07-11").dataset.range).toBe("between");
      expect(day("2027-07-12").dataset.range).toBe("end");
      expect(day("2027-07-12").dataset.preview).toBe("");
      expect(day("2027-07-12").getAttribute("aria-selected")).toBe("false");
    });

    it("pelo teclado, o dia em foco faz o mesmo papel do mouse", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      fireEvent.click(day("2027-07-09"));
      fireEvent.keyDown(day("2027-07-09"), { key: "ArrowRight" });
      fireEvent.keyDown(day("2027-07-10"), { key: "ArrowRight" });

      expect(day("2027-07-10").dataset.range).toBe("between");
      expect(day("2027-07-11").dataset.range).toBe("end");
    });

    it("um dia que não pode ser a saída não pinta intervalo nenhum", () => {
      render(<LiveCapsule />);
      fireEvent.click(screen.getByRole("button", { name: /Datas/ }));
      fireEvent.click(day("2027-07-09"));
      fireEvent.mouseEnter(day("2027-07-05"));

      expect(day("2027-07-07").dataset.range).toBeUndefined();
      expect(day("2027-07-09").dataset.openRange).toBe("");
    });
  });

  it("fechada, a cápsula é um grupo 'Sua reserva' e não há dialog", () => {
    renderCapsule(noDates);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("group", { name: "Sua reserva" })).toBeTruthy();
  });

  it("o total não mora mais na cápsula: ele vai para a aba", () => {
    const { container } = renderCapsule(threeNights);

    expect(container.textContent).not.toMatch(/Total estimado/);
    expect(screen.getAllByText(/R\$/)).toHaveLength(1);
  });
});
