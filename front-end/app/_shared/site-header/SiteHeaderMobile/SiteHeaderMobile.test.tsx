// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NAV_ITEMS } from "@/app/_shared/site-header/header-utils/header-items";

const { route, push, nav } = vi.hoisted(() => ({
  route: { pathname: "/" },
  push: vi.fn(),
  nav: {
    goToSection: vi.fn(() => true),
    curtainTo: vi.fn(() => false),
  },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useRouter: () => ({ push }),
}));

/*
 * A rolagem e a cortina têm os próprios testes: aqui só importa para onde o
 * leque manda. Sem cortina (curtainTo false), a troca de página é o push.
 */
vi.mock("@/app/_shared/lib/section-nav", () => ({
  goToSection: nav.goToSection,
  curtainTo: nav.curtainTo,
  followWithCurtain: () => undefined,
  setHash: () => undefined,
}));

vi.mock("@/app/_shared/overlays/CurtainLink/CurtainLink", () => ({
  default: ({ href, label: _label, ...rest }: { href: string; label?: string } & Record<string, unknown>) => (
    <a href={href} {...rest} />
  ),
}));

/* A marca não é o assunto aqui. */
vi.mock("@/app/_shared/site-header/header-utils/HeaderBrand/HeaderBrand", () => ({ default: () => null }));

import PanelProvider from "@/app/_shared/panels/PanelProvider/PanelProvider";
import SiteHeaderMobile from "./SiteHeaderMobile";

const FIRST = NAV_ITEMS[0];
const SECOND = NAV_ITEMS[1];
const LAST = NAV_ITEMS[NAV_ITEMS.length - 1];

function renderHeader() {
  render(
    <PanelProvider>
      <SiteHeaderMobile />
    </PanelProvider>,
  );
}

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
}

function card(label: string): HTMLElement {
  return screen.getByRole("button", { name: label });
}

function selectedLabel(): string | null {
  return document.querySelector("[data-selected]")?.getAttribute("aria-label") ?? null;
}

function stage(): HTMLElement {
  return screen.getByRole("navigation", { name: "Seções da página" });
}

/* Um toque que anda `distance` px na horizontal antes de soltar. */
function swipe(target: HTMLElement, distance: number) {
  fireEvent.pointerDown(target, { clientX: 100, pointerId: 1 });
  fireEvent.pointerMove(target, { clientX: 100 + distance, pointerId: 1 });
  fireEvent.pointerUp(target, { clientX: 100 + distance, pointerId: 1 });
}

beforeEach(() => {
  route.pathname = "/";
  push.mockReset();
  nav.goToSection.mockClear();
  nav.curtainTo.mockClear();
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  /* O jsdom não tem captura de ponteiro; o arrasto só precisa que ela exista. */
  Element.prototype.setPointerCapture = () => undefined;
});

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
  delete (Element.prototype as Partial<Element>).setPointerCapture;
});

describe("SiteHeaderMobile", () => {
  it("tocar no cartão do centro vai para a seção e fecha o menu", () => {
    renderHeader();
    openMenu();
    fireEvent.click(card(FIRST.label));

    expect(nav.goToSection).toHaveBeenCalledWith(FIRST.id, FIRST.label);
    expect(screen.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("fora da landing, o cartão do centro abre /#secao", () => {
    route.pathname = "/minhas-reservas";
    renderHeader();
    openMenu();
    fireEvent.click(card(FIRST.label));

    expect(nav.goToSection).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith(`/#${FIRST.id}`);
  });

  it("tocar num cartão de lado só o traz para o centro", () => {
    renderHeader();
    openMenu();
    fireEvent.click(card(SECOND.label));

    expect(selectedLabel()).toBe(SECOND.label);
    expect(nav.goToSection).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("um toque que mexe menos de 7 px ainda é um toque", () => {
    renderHeader();
    openMenu();
    swipe(card(FIRST.label), 4);
    fireEvent.click(card(FIRST.label));

    expect(nav.goToSection).toHaveBeenCalledWith(FIRST.id, FIRST.label);
  });

  it("um arrasto de mais de 7 px não vira clique no cartão", () => {
    renderHeader();
    openMenu();
    swipe(card(FIRST.label), 8);
    fireEvent.click(card(FIRST.label));

    expect(selectedLabel()).toBe(FIRST.label);
    expect(nav.goToSection).not.toHaveBeenCalled();
  });

  it("as setas do teclado dão a volta no anel", () => {
    renderHeader();
    openMenu();

    fireEvent.keyDown(stage(), { key: "ArrowLeft" });
    expect(selectedLabel()).toBe(LAST.label);

    fireEvent.keyDown(stage(), { key: "ArrowRight" });
    expect(selectedLabel()).toBe(FIRST.label);
  });

  it("Esc fecha o menu e devolve o foco ao botão", () => {
    renderHeader();
    openMenu();
    expect(document.activeElement).toBe(card(FIRST.label));

    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });

    const button = screen.getByRole("button", { name: "Menu" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });
});
