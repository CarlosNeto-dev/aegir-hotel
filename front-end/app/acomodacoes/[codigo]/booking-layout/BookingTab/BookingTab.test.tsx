// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Sem cortina montada (como no jsdom): a troca de página segue direto pelo router. */
vi.mock("@/app/_shared/lib/section-nav", () => ({ curtainTo: () => false, followWithCurtain: () => undefined }));
import type { SuiteView } from "@/app/_shared/lib/data/suite-details";

const mocks = vi.hoisted(() => ({
  auth: { guest: { name: "Ana" } as object | null, status: "ready" },
  openAccountView: vi.fn(),
  createBooking: vi.fn(),
  push: vi.fn(),
  tv: false,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

vi.mock("@/app/_shared/lib/device/useTvMode", () => ({ useTvMode: () => mocks.tv }));

vi.mock("@/app/_shared/auth/AuthProvider/AuthProvider", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/app/_shared/panels/PanelProvider/PanelProvider", () => ({
  usePanels: () => ({ openAccountView: mocks.openAccountView }),
}));
vi.mock("@/app/_shared/lib/api/endpoints/bookings", () => ({ createBooking: mocks.createBooking }));

import BookingTab from "./BookingTab";

const cliff = {
  id: "1",
  code: "suite-falesia",
  name: "Suíte Falésia",
  description: "",
  capacity: 2,
  nightlyRate: 8700,
  photoUrl: "",
  amenities: [],
  details: null,
  photos: [],
} as unknown as SuiteView;

const today = "2027-07-01";
const valid = { checkIn: "2027-07-09", checkOut: "2027-07-12", guests: 2 };
const empty = { checkIn: null, checkOut: null, guests: 2 };

function renderTab(stay: typeof valid | typeof empty = valid) {
  const view = render(<BookingTab suite={cliff} stay={stay} today={today} />);
  return {
    ...view,
    tab: view.container.firstElementChild as HTMLElement,
    pill: () => screen.getByRole("button"),
    state: () => view.container.querySelector("[data-state]")?.getAttribute("data-state"),
  };
}

async function wait(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

async function hold(pill: HTMLElement, ms: number) {
  fireEvent.pointerDown(pill, { pointerId: 1 });
  await wait(ms);
}

beforeEach(() => {
  vi.useFakeTimers();
  mocks.auth = { guest: { name: "Ana" }, status: "ready" };
  mocks.tv = false;
  mocks.openAccountView.mockReset();
  mocks.createBooking.mockReset();
  mocks.push.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.location.hash = "";
});

describe("BookingTab", () => {
  it("sem estadia válida, a aba fica escondida e fora do Tab", () => {
    const { tab } = renderTab(empty);

    expect(tab.hasAttribute("data-up")).toBe(false);
    expect(tab.hasAttribute("inert")).toBe(true);
  });

  it("com a estadia, sobe com as noites, os hóspedes e o total no botão", () => {
    const { tab, pill } = renderTab();

    expect(tab.hasAttribute("data-up")).toBe(true);
    expect(screen.getByText("3 noites · 2 hóspedes")).toBeTruthy();
    expect(pill().textContent).toMatch(/Segure para reservar/i);
    expect(pill().textContent).toMatch(/R\$ 26\.100/);
  });

  it("soltar antes de encher não envia nada", async () => {
    const { pill } = renderTab();

    await hold(pill(), 600);
    fireEvent.pointerUp(pill(), { pointerId: 1 });
    await wait(2000);

    expect(mocks.createBooking).not.toHaveBeenCalled();
  });

  it("segurar 1,2 s envia o pedido uma vez, com a estadia", async () => {
    mocks.createBooking.mockReturnValue(new Promise(() => {}));
    const { pill } = renderTab();

    await hold(pill(), 1200);
    fireEvent.pointerDown(pill(), { pointerId: 1 });
    await wait(1200);

    expect(mocks.createBooking).toHaveBeenCalledTimes(1);
    expect(mocks.createBooking).toHaveBeenCalledWith({
      code: "suite-falesia",
      checkIn: "2027-07-09",
      checkOut: "2027-07-12",
      guests: 2,
    });
  });

  it("Enter segurado faz o mesmo; soltar antes cancela", async () => {
    mocks.createBooking.mockReturnValue(new Promise(() => {}));
    const { pill } = renderTab();

    fireEvent.keyDown(pill(), { key: "Enter" });
    await wait(500);
    fireEvent.keyUp(pill(), { key: "Enter" });
    expect(mocks.createBooking).not.toHaveBeenCalled();

    fireEvent.keyDown(pill(), { key: " " });
    await wait(1200);
    expect(mocks.createBooking).toHaveBeenCalledTimes(1);
  });

  it("201: a pílula verde diz que a reserva foi solicitada e vira o caminho, sem o texto ao lado", async () => {
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const { state, pill } = renderTab();

    await hold(pill(), 1200);

    expect(state()).toBe("done");
    expect(pill().textContent).toMatch(/Reserva solicitada/);
    expect(pill().textContent).toMatch(/Ver em Minhas reservas/);
    expect(screen.queryByText(/Próximo passo/)).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByText("Reserva solicitada.")).toBeTruthy();
  });

  it("201: um toque novo na pílula abre Minhas reservas", async () => {
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const { pill } = renderTab();
    await hold(pill(), 1200);

    fireEvent.pointerDown(pill(), { pointerId: 2 });
    fireEvent.click(pill());

    expect(mocks.push).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("201: soltar o dedo que reservou não abre nada sozinho", async () => {
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const { pill } = renderTab();
    await hold(pill(), 1200);

    fireEvent.pointerUp(pill(), { pointerId: 1 });
    fireEvent.click(pill());

    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("201: Enter novo abre; a repetição da tecla que reservou não", async () => {
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const { pill } = renderTab();
    fireEvent.keyDown(pill(), { key: "Enter" });
    await wait(1200);

    fireEvent.keyDown(pill(), { key: "Enter", repeat: true });
    fireEvent.click(pill());
    expect(mocks.push).not.toHaveBeenCalled();

    fireEvent.keyUp(pill(), { key: "Enter" });
    fireEvent.keyDown(pill(), { key: "Enter" });
    fireEvent.click(pill());
    expect(mocks.push).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("201 na prévia da TV (#tv): Minhas reservas abre também em TV", async () => {
    window.location.hash = "#tv";
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const { pill } = renderTab();
    await hold(pill(), 1200);

    fireEvent.pointerDown(pill(), { pointerId: 2 });
    fireEvent.click(pill());

    expect(mocks.push).toHaveBeenCalledWith("/minhas-reservas#tv");
  });

  it("201 no StrictMode (o next dev monta duas vezes): a pílula também chega a reserva solicitada", async () => {
    mocks.createBooking.mockResolvedValue({ ok: true, booking: {} });
    const view = render(
      <StrictMode>
        <BookingTab suite={cliff} stay={valid} today={today} />
      </StrictMode>,
    );

    await hold(screen.getByRole("button"), 1200);

    expect(view.container.querySelector("[data-state]")?.getAttribute("data-state")).toBe("done");
  });

  it("409: vermelho, outras datas; a pílula volta ao repouso em 2,6 s e o motivo fica", async () => {
    mocks.createBooking.mockResolvedValue({ ok: false, reason: "unavailable" });
    const { state, pill } = renderTab();

    await hold(pill(), 1200);
    expect(state()).toBe("failed");
    expect(pill().textContent).toMatch(/Escolha outras datas/);
    expect(screen.getByText("Não há suíte livre nessas datas.")).toBeTruthy();

    fireEvent.pointerUp(pill(), { pointerId: 1 });
    await wait(2600);
    expect(state()).toBe("idle");
    expect(pill().textContent).toMatch(/Segure para reservar/);
    expect(screen.getByText("Não há suíte livre nessas datas.")).toBeTruthy();
  });

  it("o motivo da recusa sai quando a pessoa tenta de novo", async () => {
    mocks.createBooking.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    mocks.createBooking.mockReturnValue(new Promise(() => {}));
    const { pill } = renderTab();

    await hold(pill(), 1200);
    fireEvent.pointerUp(pill(), { pointerId: 1 });
    await wait(2600);

    fireEvent.pointerDown(pill(), { pointerId: 2 });
    expect(screen.queryByText("Não há suíte livre nessas datas.")).toBeNull();
    expect(screen.getByText("3 noites · 2 hóspedes")).toBeTruthy();
  });

  it("o motivo da recusa sai quando a estadia muda", async () => {
    mocks.createBooking.mockResolvedValue({ ok: false, reason: "unavailable" });
    const view = renderTab();

    await hold(view.pill(), 1200);
    fireEvent.pointerUp(view.pill(), { pointerId: 1 });
    await wait(2600);
    view.rerender(<BookingTab suite={cliff} stay={{ ...valid, checkOut: "2027-07-13" }} today={today} />);

    expect(screen.queryByText("Não há suíte livre nessas datas.")).toBeNull();
    expect(screen.getByText("4 noites · 2 hóspedes")).toBeTruthy();
  });

  it("trocar a estadia enquanto envia não perde a reserva: a pílula espera a resposta e diz que saiu", async () => {
    let answer: (value: unknown) => void = () => {};
    mocks.createBooking.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const view = renderTab();

    await hold(view.pill(), 1200);
    fireEvent.pointerUp(view.pill(), { pointerId: 1 });
    view.rerender(<BookingTab suite={cliff} stay={{ ...valid, checkOut: "2027-07-13" }} today={today} />);
    expect(view.state()).toBe("sending");

    await act(async () => {
      answer({ ok: true, booking: {} });
    });
    expect(view.state()).toBe("done");
    expect(screen.getByText("Reserva solicitada.")).toBeTruthy();
    expect(screen.getByText("3 noites · 2 hóspedes")).toBeTruthy();

    await wait(1000);
    fireEvent.pointerDown(view.pill(), { pointerId: 2 });
    fireEvent.click(view.pill());
    expect(mocks.push).toHaveBeenCalledWith("/minhas-reservas");
  });

  it("depois do sucesso de uma estadia antiga, mudar de novo traz a pílula da estadia nova", async () => {
    let answer: (value: unknown) => void = () => {};
    mocks.createBooking.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const view = renderTab();

    await hold(view.pill(), 1200);
    view.rerender(<BookingTab suite={cliff} stay={{ ...valid, checkOut: "2027-07-13" }} today={today} />);
    await act(async () => {
      answer({ ok: true, booking: {} });
    });
    view.rerender(<BookingTab suite={cliff} stay={{ ...valid, checkOut: "2027-07-14" }} today={today} />);

    expect(view.state()).toBe("idle");
    expect(screen.getByText("5 noites · 2 hóspedes")).toBeTruthy();
  });

  it("a estadia que deixa de valer enquanto envia não esconde a aba até a resposta", async () => {
    let answer: (value: unknown) => void = () => {};
    mocks.createBooking.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const view = renderTab();

    await hold(view.pill(), 1200);
    view.rerender(<BookingTab suite={cliff} stay={empty} today={today} />);
    expect(view.tab.hasAttribute("data-up")).toBe(true);

    await act(async () => {
      answer({ ok: true, booking: {} });
    });
    expect(view.state()).toBe("done");
    expect(view.tab.hasAttribute("inert")).toBe(false);
  });

  it("a rede caída também vira recusa, sem ficar presa em enviando", async () => {
    mocks.createBooking.mockResolvedValue({ ok: false, reason: "error" });
    const { state, pill } = renderTab();

    await hold(pill(), 1200);
    expect(state()).toBe("failed");
    expect(screen.getByText("Tente de novo em instantes.")).toBeTruthy();
  });

  it("sessão que terminou no meio: volta ao repouso e abre o entrar", async () => {
    mocks.createBooking.mockResolvedValue({ ok: false, reason: "signedOut" });
    const { state, pill } = renderTab();

    await hold(pill(), 1200);

    expect(state()).toBe("idle");
    expect(mocks.openAccountView).toHaveBeenCalledWith("signIn");
  });

  it("sem login, o primeiro toque já abre o entrar, sem enviar", async () => {
    mocks.auth = { guest: null, status: "ready" };
    const { pill } = renderTab();

    await hold(pill(), 1200);

    expect(mocks.openAccountView).toHaveBeenCalledWith("signIn");
    expect(mocks.createBooking).not.toHaveBeenCalled();
  });

  it("com infoSlot, o resumo mora no slot e a pílula fica no lugar", () => {
    const slot = document.body.appendChild(document.createElement("div"));
    const view = render(<BookingTab suite={cliff} stay={valid} today={today} infoSlot={slot} />);

    expect(slot.textContent).toContain("Sua estadia");
    expect(slot.textContent).toContain("3 noites · 2 hóspedes");
    expect(slot.querySelector("button")).toBeNull();
    expect(view.container.textContent).not.toContain("Sua estadia");
    expect(view.container.querySelector("button")?.textContent).toMatch(/Segure para reservar/);
    slot.remove();
  });

  it("com infoSlot, a estadia que deixa de valer tira o resumo do slot", () => {
    const slot = document.body.appendChild(document.createElement("div"));
    const view = render(<BookingTab suite={cliff} stay={valid} today={today} infoSlot={slot} />);

    view.rerender(<BookingTab suite={cliff} stay={empty} today={today} infoSlot={slot} />);

    expect(slot.textContent).toBe("");
    slot.remove();
  });

  it("na TV, a pílula diz para segurar o OK do controle", () => {
    mocks.tv = true;
    const { pill } = renderTab();

    expect(pill().textContent).toContain("Segure OK para reservar");
  });

  it("na TV sem login, a pílula diz Entrar para reservar", () => {
    mocks.tv = true;
    mocks.auth = { guest: null, status: "ready" };
    const { pill } = renderTab();

    expect(pill().textContent).toContain("Entrar para reservar");
    expect(pill().textContent).not.toContain("Segure");
  });
});
