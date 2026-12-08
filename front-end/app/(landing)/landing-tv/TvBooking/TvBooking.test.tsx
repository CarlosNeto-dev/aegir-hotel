// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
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

const mocks = vi.hoisted(() => ({
  auth: { guest: { name: "Ana" } as object | null, status: "ready" },
  openAccountView: vi.fn(),
  createBooking: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => true }));
vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({
  useAuth: () => mocks.auth,
}));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ layer: null, openAccountView: mocks.openAccountView }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/app/_shared/lib/api/endpoints/bookings", () => ({ createBooking: mocks.createBooking }));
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
  mocks.auth = { guest: { name: "Ana" }, status: "ready" };
  mocks.openAccountView.mockReset();
  mocks.createBooking.mockReset();
  mocks.push.mockReset();
  // jsdom não tem matchMedia; aqui ninguém pede menos movimento.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-07-01T12:00:00Z"));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.location.hash = "";
});

/* A pílula de segurar: o nome dela muda com o estado (repouso, enviando, solicitada). */
function pill(): HTMLElement {
  const button = document.querySelector<HTMLElement>("button[data-state]");
  if (!button) throw new Error("A pílula de reserva não está na tela.");
  return button;
}

async function wait(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

/* O OK do controle remoto chega como Enter; segurar é não soltar a tecla. */
function pressOk() {
  fireEvent.keyDown(pill(), { key: "Enter" });
}

describe("TvBooking", () => {
  it("o resumo da estadia mora no pé do painel, e a pílula fica fora dele", () => {
    renderBooking();

    const panel = screen.getByRole("region", { name: "Sua reserva" });
    const pill = screen.getByRole("button", { name: /Segure OK para reservar/ });

    expect(within(panel).getByText("3 noites · 2 hóspedes")).toBeTruthy();
    expect(panel.contains(pill)).toBe(false);
  });

  /*
   * A pílula enche com o tempo dos setTimeout e dos quadros: aqui o relógio
   * inteiro é falso, e não só a data.
   */
  describe("segurar OK", () => {
    beforeEach(() => {
      vi.useRealTimers();
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2027-07-01T12:00:00Z"));
    });

    it("OK segurado 1,2 s reserva a suíte uma vez, com a estadia", async () => {
      mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
      renderBooking();
      pressOk();
      fireEvent.keyDown(pill(), { key: "Enter", repeat: true });
      await wait(1200);
      fireEvent.keyDown(pill(), { key: "Enter", repeat: true });
      await wait(1200);

      expect(mocks.createBooking).toHaveBeenCalledTimes(1);
      expect(mocks.createBooking).toHaveBeenCalledWith({ code: "suite-falesia", ...threeNights });
    });

    it("soltar o OK antes de 1,2 s não reserva", async () => {
      renderBooking();
      pressOk();
      await wait(1100);
      fireEvent.keyUp(pill(), { key: "Enter" });
      await wait(2000);

      expect(mocks.createBooking).not.toHaveBeenCalled();
    });

    it("sem conta, a pílula diz Entrar para reservar e o OK abre o Entrar", async () => {
      mocks.auth = { guest: null, status: "ready" };
      renderBooking();

      expect(pill().textContent).toContain("Entrar para reservar");
      pressOk();
      await wait(1200);
      expect(mocks.openAccountView).toHaveBeenCalledWith("signIn");
      expect(mocks.createBooking).not.toHaveBeenCalled();
    });

    it("o Voltar no meio do segurar tira o modo reserva da tela e nada é enviado", async () => {
      const view = renderBooking();
      pressOk();
      await wait(600);

      // O TvLanding responde ao Voltar desmontando o modo reserva; o OK nunca chega a ser solto.
      view.unmount();
      await wait(2000);
      expect(mocks.createBooking).not.toHaveBeenCalled();
    });

    it("depois do 201, um OK novo abre Minhas reservas ainda em TV", async () => {
      window.location.hash = "#tv";
      mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
      renderBooking();
      pressOk();
      await wait(1200);
      fireEvent.keyUp(pill(), { key: "Enter" });
      expect(mocks.push).not.toHaveBeenCalled();

      const done = screen.getByRole("button", { name: /Reserva solicitada/ });
      expect(done).toBe(pill());
      fireEvent.keyDown(done, { key: "Enter" });
      fireEvent.click(done);
      expect(mocks.push).toHaveBeenCalledWith("/minhas-reservas#tv");
    });
  });
});
