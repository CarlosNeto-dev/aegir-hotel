// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccommodationType } from "@/app/_shared/lib/api/endpoints/accommodations";

const { toggle, panels, catalog, booking } = vi.hoisted(() => ({
  toggle: vi.fn(),
  panels: { layer: null as string | null },
  catalog: { data: null as AccommodationType[] | null, loading: true },
  booking: { expanded: false, closing: false },
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/app/_shared/panels/PanelProvider/usePanels", () => ({
  usePanels: () => ({ layer: panels.layer, toggle }),
}));
vi.mock("@/app/_shared/auth/AuthProvider/useAuth", () => ({
  useAuth: () => ({ guest: null, status: "ready" }),
}));
vi.mock("@/app/_shared/catalog/CatalogProvider/useCatalog", () => ({
  useCatalog: () => ({ data: catalog.data, error: null, loading: catalog.loading, retry: () => {} }),
}));
// O arco, as páginas das seções e o modo reserva usam GSAP e a API; aqui
// importa só quem o TvLanding desenha e o que ele passa.
vi.mock("@/app/(landing)/landing-tv/TvArc/TvArc", () => ({ default: () => <div data-arc="" /> }));
vi.mock("@/app/(landing)/landing-tv/TvSection/TvSection", () => ({
  default: ({
    chapter,
    index,
    action,
  }: {
    chapter: { id: string; items: { id: string }[] };
    index: number;
    action?: { label: string; onPress: () => void };
  }) => (
    <div data-section={chapter.id} data-item={chapter.items[index].id} data-tv-scroll="">
      {action && (
        <button type="button" onClick={action.onPress}>
          {`OK · ${action.label}`}
        </button>
      )}
    </div>
  ),
}));
vi.mock("@/app/(landing)/landing-tv/TvIsland/TvIsland", () => ({ default: () => <div data-island="" /> }));
vi.mock("@/app/(landing)/landing-tv/TvBooking/TvBooking", () => ({
  default: ({ suite }: { suite: { code: string } }) => (
    <div data-tv-booking="" data-code={suite.code}>
      <button type="button" aria-expanded={booking.expanded}>
        Gaveta
      </button>
      {booking.closing && (
        <div inert>
          <div role="dialog" aria-label="Calendário fechando" />
        </div>
      )}
    </div>
  ),
}));

import { requestTvBooking, takeTvBookingRequest } from "@/app/_shared/lib/device/tv-booking-request";
import { HINT_IDLE_MS } from "@/app/_shared/lib/device/useIdleHint";
import TvLanding from "./TvLanding";

function type(code: string, capacity: number): AccommodationType {
  return {
    id: code,
    code,
    name: `Suíte ${code}`,
    description: "",
    capacity,
    nightlyRate: 12400,
    photoUrl: "/photos/suite-cliff.webp",
    amenities: [],
  } as unknown as AccommodationType;
}

/* A cápsula Tema/Ajustes mora fora do TvLanding, como na página. */
function renderWithCapsule() {
  const capsule = document.createElement("div");
  capsule.setAttribute("data-settings-capsule", "");
  capsule.innerHTML = `<button type="button">Tema</button><button type="button">Ajustes</button>`;
  document.body.append(capsule);
  return render(<TvLanding />);
}

const section = () => document.querySelector<HTMLElement>("[data-section]");
const bookingMode = () => document.querySelector<HTMLElement>("[data-tv-booking]");
const hint = () => document.querySelector("p[data-tv-hint]");

function openSuites() {
  fireEvent.click(screen.getByRole("button", { name: "Reservar" }));
}

beforeEach(() => {
  toggle.mockReset();
  panels.layer = null;
  catalog.data = null;
  catalog.loading = true;
  booking.expanded = false;
  booking.closing = false;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  takeTvBookingRequest();
});

describe("TvLanding", () => {
  it("no início, mostra Reservar e a conta", () => {
    renderWithCapsule();

    screen.getByRole("button", { name: "Reservar" });
    screen.getByRole("button", { name: "Entrar na sua conta" });
  });

  it("▲ sobe para Reservar, e ▶ anda por Reservar, conta, Tema e Ajustes", () => {
    renderWithCapsule();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(document.activeElement?.textContent).toBe("Reservar");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Entrar na sua conta");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.textContent).toBe("Tema");

    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.activeElement?.textContent).toBe("Ajustes");
  });

  it("o Reservar de cima abre o capítulo Onde dormir", () => {
    renderWithCapsule();

    openSuites();

    expect(section()?.dataset.section).toBe("suites");
  });

  it("numa seção com texto que não cabe, ▼ e ▲ rolam o texto, e o ▲ no topo volta para o arco", () => {
    renderWithCapsule();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "Enter" });

    const page = document.querySelector<HTMLElement>("[data-tv-scroll]");
    expect(page).not.toBeNull();
    Object.defineProperty(page, "scrollHeight", { value: 1000 });
    Object.defineProperty(page, "clientHeight", { value: 400 });

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(page?.scrollTop).toBe(280);

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(page?.scrollTop).toBe(0);
    expect(section()).not.toBeNull();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(section()).toBeNull();
  });

  it("▼ desce de novo para o arco", () => {
    renderWithCapsule();

    fireEvent.keyDown(window, { key: "ArrowUp" });
    fireEvent.keyDown(window, { key: "ArrowDown" });

    expect(document.activeElement).toBe(document.body);
  });

  it("a dica das teclas fica sempre na tela e para o leitor de tela; a primeira tecla só a aquieta, e o tempo parado a acende", () => {
    vi.useFakeTimers();
    renderWithCapsule();

    expect(hint()?.hasAttribute("aria-hidden")).toBe(false);
    expect(hint()?.hasAttribute("data-quiet")).toBe(false);

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(hint()?.hasAttribute("data-quiet")).toBe(true);
    expect(hint()?.textContent).toContain("OK abrir");

    act(() => vi.advanceTimersByTime(HINT_IDLE_MS));
    expect(hint()?.hasAttribute("data-quiet")).toBe(false);
    vi.useRealTimers();
  });

  it("com um painel aberto (Ajustes, conta), a dica diz que o Voltar fecha", () => {
    panels.layer = "settings";
    renderWithCapsule();

    expect(hint()?.textContent).toContain("Voltar fecha");
  });

  describe("modo reserva", () => {
    beforeEach(() => {
      catalog.data = [type("a", 2), type("b", 4)];
      catalog.loading = false;
    });

    function enterB() {
      renderWithCapsule();
      openSuites();
      fireEvent.keyDown(window, { key: "ArrowRight" });
      fireEvent.keyDown(window, { key: "Enter" });
    }

    it("OK numa suíte do Onde dormir abre o modo reserva dela", () => {
      enterB();

      expect(bookingMode()?.dataset.code).toBe("b");
      expect(section()).toBeNull();
      expect(document.querySelector("[data-arc]")).toBeNull();
    });

    it("o botão da página do Onde dormir também abre o modo reserva", () => {
      renderWithCapsule();
      openSuites();

      fireEvent.click(screen.getByRole("button", { name: "OK · Reservar esta suíte" }));

      expect(bookingMode()?.dataset.code).toBe("a");
    });

    it("Voltar sai do modo reserva para Onde dormir, na suíte da reserva", () => {
      enterB();

      fireEvent.keyDown(window, { key: "Escape" });

      expect(bookingMode()).toBeNull();
      expect(section()?.dataset.section).toBe("suites");
      expect(section()?.dataset.item).toBe("b");
    });

    it("Voltar com algo aberto não sai do modo reserva", () => {
      booking.expanded = true;
      enterB();

      fireEvent.keyDown(window, { key: "Escape" });

      expect(bookingMode()).not.toBeNull();
    });

    it("um calendário que ainda está fechando (inert) não segura o Voltar", () => {
      booking.closing = true;
      enterB();

      fireEvent.keyDown(window, { key: "Escape" });

      expect(bookingMode()).toBeNull();
    });

    it("com um painel aberto, as teclas não mexem no modo reserva", () => {
      const view = renderWithCapsule();
      openSuites();
      fireEvent.keyDown(window, { key: "Enter" });

      panels.layer = "account";
      view.rerender(<TvLanding />);
      fireEvent.keyDown(window, { key: "Escape" });

      expect(bookingMode()).not.toBeNull();
    });

    it("um pedido com código abre o modo reserva daquela suíte", () => {
      requestTvBooking({ code: "b" });
      renderWithCapsule();

      expect(bookingMode()?.dataset.code).toBe("b");
    });

    it("um pedido sem código abre o Onde dormir", () => {
      requestTvBooking({ code: null });
      renderWithCapsule();

      expect(bookingMode()).toBeNull();
      expect(section()?.dataset.section).toBe("suites");
    });

    it("um código que não existe abre a primeira suíte", () => {
      requestTvBooking({ code: "x" });
      renderWithCapsule();

      expect(bookingMode()?.dataset.code).toBe("a");
    });

    it("o pedido espera o catálogo chegar", () => {
      catalog.data = null;
      catalog.loading = true;
      requestTvBooking({ code: "b" });
      const view = renderWithCapsule();
      expect(bookingMode()).toBeNull();

      catalog.data = [type("a", 2), type("b", 4)];
      catalog.loading = false;
      view.rerender(<TvLanding />);

      expect(bookingMode()?.dataset.code).toBe("b");
    });

    it("a dica muda no Onde dormir e no modo reserva", () => {
      renderWithCapsule();
      openSuites();
      expect(hint()?.textContent).toContain("OK reservar");

      fireEvent.keyDown(window, { key: "Enter" });
      expect(hint()?.textContent).toContain("OK segurado: reservar");
      expect(hint()?.textContent).toContain("Voltar · Onde dormir");
    });
  });

  it("OK no aviso do catálogo não abre nada", () => {
    renderWithCapsule();
    openSuites();

    expect(section()?.dataset.item).toBe("catalogo");
    expect(screen.queryByRole("button", { name: /Reservar esta suíte/ })).toBeNull();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(bookingMode()).toBeNull();
  });
});
